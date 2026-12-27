<?php

declare(strict_types=1);

namespace App\Services\Catalog;

use App\Models\Product;
use App\Models\ProductBulkBatch;
use App\Models\SellerOffer;
use Illuminate\Database\DeadlockException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AdvancedBulkEditor
{
    public function __construct(private CatalogCache $cache, private BulkProductSnapshot $snapshots, private BulkOfferWriter $offers) {}

    public function history(string $actorId): array
    {
        return ProductBulkBatch::query()->where('actor_id', $actorId)->latest()->limit(30)->get()->map(fn ($batch) => [
            'id' => $batch->id, 'status' => $batch->status, 'created_at' => $batch->created_at?->toISOString(),
            'updated' => $batch->result['updated'] ?? 0, 'failed' => $batch->result['failed'] ?? 0,
            'can_undo' => ! $batch->reverted_at && collect($batch->entries)->contains(fn ($entry) => ! ($entry['reverted'] ?? false)),
        ])->all();
    }

    public function preview(array $rows): array
    {
        $valid = [];
        $errors = [];
        foreach ($rows as $row) {
            try {
                $product = Product::query()->with('variants.offers.inventories')->findOrFail($row['id']);
                $this->validate($product, $row);
                $offer = $this->offers->resolve($product, $row['changes']);
                $values = $product->only(BulkProductSnapshot::PRODUCT_FIELDS);
                if ($offer) {
                    $values += ['price' => (int) $offer->price, 'compare_at_price' => $offer->compare_at_price === null ? null : (int) $offer->compare_at_price, 'offer_status' => $offer->status];
                    $stocks = empty($row['changes']['warehouse_id']) ? $offer->inventories : $offer->inventories->where('warehouse_id', $row['changes']['warehouse_id']);
                    $values['stock'] = (int) $stocks->sum(fn ($item) => $item->availableQuantity());
                    $values['low_stock_threshold'] = (int) ($stocks->max('low_stock_threshold') ?? 0);
                }
                $fields = [];
                foreach ($row['changes'] as $key => $value) {
                    if (! in_array($key, ['offer_id', 'warehouse_id'], true)) {
                        $fields[] = ['field' => $key, 'before' => $values[$key] ?? null, 'after' => $value];
                    }
                }
                $valid[] = ['id' => $product->id, 'name' => $product->name, 'fields' => $fields];
            } catch (\Throwable $error) {
                $errors[] = $this->error($row['id'], $error);
            }
        }

        return ['rows' => $valid, 'errors' => $errors, 'valid' => count($valid), 'failed' => count($errors)];
    }

    public function save(array $rows, string $actorId, ?string $requestKey = null): array
    {
        $hash = hash('sha256', json_encode($rows, JSON_THROW_ON_ERROR));
        $batch = ProductBulkBatch::query()->firstOrCreate(
            ['actor_id' => $actorId, 'request_key' => $requestKey ?? (string) Str::uuid()],
            ['payload_hash' => $hash],
        );
        $result = DB::transaction(function () use ($batch, $rows, $hash, $actorId): array {
            $batch = ProductBulkBatch::query()->lockForUpdate()->findOrFail($batch->id);
            if ($batch->payload_hash !== $hash) {
                throw ValidationException::withMessages(['request_key' => 'شناسه درخواست قبلاً برای تغییرات دیگری استفاده شده است.']);
            }
            if ($batch->result !== null) {
                return $batch->result;
            }
            $saved = [];
            $errors = [];
            $entries = [];
            usort($rows, fn ($a, $b) => strcmp($a['id'], $b['id']));
            foreach ($rows as $row) {
                try {
                    $entry = DB::transaction(function () use ($row, $actorId, $batch): array {
                        $product = $this->locked($row['id']);
                        $this->validate($product, $row);
                        $offer = $this->offers->resolve($product, $row['changes']);
                        $before = $this->snapshots->capture($product);
                        $payload = array_intersect_key($row['changes'], array_flip(BulkProductSnapshot::PRODUCT_FIELDS));
                        if ($payload) {
                            $product->update($payload);
                        }
                        if ($offer) {
                            $this->offers->write($product, $offer, $row['changes'], $actorId, $batch->id);
                        }
                        $after = $this->snapshots->capture($product->fresh('variants.offers.inventories'));

                        return ['id' => $product->id, 'name' => $product->name, 'before' => $before, 'after_revision' => $this->snapshots->hash($after), 'changes' => $row['changes']];
                    });
                    $entries[] = $entry;
                    $saved[] = $row['id'];
                } catch (DeadlockException $error) {
                    throw $error;
                } catch (\Throwable $error) {
                    $errors[] = $this->error($row['id'], $error);
                }
            }
            $result = ['batch_id' => $batch->id, 'updated' => count($saved), 'saved_ids' => $saved, 'failed' => count($errors), 'errors' => $errors];
            $batch->update(['status' => $errors ? 'partial' : 'completed', 'entries' => $entries, 'result' => $result]);

            return $result;
        }, 3);
        $this->cache->bump();

        return $result;
    }

    public function undo(ProductBulkBatch $batch, string $actorId): array
    {
        abort_unless($batch->actor_id === $actorId, 403);
        $result = DB::transaction(function () use ($batch, $actorId): array {
            $batch = ProductBulkBatch::query()->lockForUpdate()->findOrFail($batch->id);
            if ($batch->reverted_at) {
                return ['updated' => 0, 'failed' => 0, 'errors' => []];
            }
            $updated = 0;
            $errors = [];
            $entries = $batch->entries ?? [];
            foreach ($entries as &$entry) {
                if ($entry['reverted'] ?? false) {
                    continue;
                }
                try {
                    DB::transaction(function () use ($entry, $actorId, $batch): void {
                        $product = $this->locked($entry['id']);
                        $current = $this->snapshots->capture($product);
                        $current['product'] = array_intersect_key($current['product'], $entry['before']['product']);
                        if ($this->snapshots->hash($current) !== $entry['after_revision']) {
                            throw new BulkEditConflict('پس از این عملیات، محصول یا موجودی تغییر کرده است؛ بازگردانی خودکار مجاز نیست.');
                        }
                        $product->update($entry['before']['product']);
                        foreach ($entry['before']['offers'] as $savedOffer) {
                            $offer = SellerOffer::query()->findOrFail($savedOffer['id']);
                            $offer->update(array_intersect_key($savedOffer, array_flip(['price', 'compare_at_price', 'status'])));
                            $beforeIds = array_column($savedOffer['inventories'], 'id');
                            foreach ($offer->inventories()->get() as $inventory) {
                                $old = collect($savedOffer['inventories'])->firstWhere('id', $inventory->id);
                                $quantity = $old ? $old['quantity'] : 0;
                                $this->offers->adjust($inventory, $quantity - (int) $inventory->quantity, $actorId, 'undo:'.$batch->id);
                                if ($old) {
                                    $inventory->update(['low_stock_threshold' => $old['low_stock_threshold']]);
                                } elseif (! in_array($inventory->id, $beforeIds, true)) {
                                    $inventory->delete();
                                }
                            }
                            $this->offers->recordPrice($product, $offer);
                        }
                    });
                    $entry['reverted'] = true;
                    $updated++;
                } catch (DeadlockException $error) {
                    throw $error;
                } catch (\Throwable $error) {
                    $errors[] = $this->error($entry['id'], $error);
                }
            }
            unset($entry);
            $batch->update(['entries' => $entries, 'status' => $errors ? 'partially_reverted' : 'reverted', 'reverted_at' => $errors ? null : now()]);

            return ['updated' => $updated, 'failed' => count($errors), 'errors' => $errors];
        }, 3);
        $this->cache->bump();

        return $result;
    }

    private function locked(string $id): Product
    {
        $product = Product::query()->lockForUpdate()->findOrFail($id);
        $product->load(['variants' => fn ($q) => $q->orderBy('id')->lockForUpdate(), 'variants.offers' => fn ($q) => $q->orderBy('id')->lockForUpdate(), 'variants.offers.inventories' => fn ($q) => $q->orderBy('id')->lockForUpdate()]);

        return $product;
    }

    private function validate(Product $product, array $row): void
    {
        if (isset($row['expected_revision']) && ! hash_equals($this->snapshots->revision($product), $row['expected_revision'])) {
            throw new BulkEditConflict('این محصول، قیمت یا موجودی آن تغییر کرده است. ردیف را تازه‌سازی و تغییرات را دوباره بررسی کنید.');
        }
        $changes = $row['changes'];
        $starts = array_key_exists('sale_starts_at', $changes) ? $changes['sale_starts_at'] : $product->sale_starts_at;
        $ends = array_key_exists('sale_ends_at', $changes) ? $changes['sale_ends_at'] : $product->sale_ends_at;
        if ($starts && $ends && Carbon::parse($ends)->lt(Carbon::parse($starts))) {
            throw ValidationException::withMessages(['sale_ends_at' => 'پایان فروش ویژه نباید قبل از شروع آن باشد.']);
        }
        if (! empty($changes['sku']) && Product::withTrashed()->where('sku', $changes['sku'])->whereKeyNot($product->id)->exists()) {
            throw ValidationException::withMessages(['sku' => 'شناسه کالا تکراری است.']);
        }
    }

    private function error(string $id, \Throwable $error): array
    {
        if ($error instanceof BulkEditConflict) {
            return ['id' => $id, 'code' => 'conflict', 'message' => $error->getMessage()];
        }
        if ($error instanceof ValidationException) {
            return ['id' => $id, 'code' => 'validation', 'message' => collect($error->errors())->flatten()->implode(' '), 'fields' => $error->errors()];
        }
        if ($error instanceof ModelNotFoundException) {
            return ['id' => $id, 'code' => 'missing', 'message' => 'محصول یا پیشنهاد فروش دیگر در دسترس نیست.'];
        }
        report($error);

        return ['id' => $id, 'code' => 'save_failed', 'message' => 'ذخیره این ردیف انجام نشد؛ اطلاعات آن تغییر نکرد.'];
    }
}
