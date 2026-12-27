<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Actions\Catalog\BulkUpdateProducts;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkUpdateProductsRequest;
use App\Http\Requests\Admin\ProductExportRequest;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Queries\Catalog\AdminProductQuery;
use App\Queries\Catalog\CatalogOptionsQuery;
use App\Services\Catalog\ProductCatalogAdminService;
use App\Services\Pricing\AutoPricingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

final class ProductController extends Controller
{
    public function __construct(
        private AdminProductQuery $products,
        private CatalogOptionsQuery $options,
        private BulkUpdateProducts $bulkUpdate,
        private ProductCatalogAdminService $catalog,
        private AutoPricingService $pricing,
    ) {}

    public function index(Request $request)
    {
        return ProductResource::collection(
            $this->products->paginate($request->only(['q', 'status', 'category', 'brand', 'ids', 'per_page', 'trash', 'pricing', 'stock', 'sort'])),
        );
    }

    public function options(): JsonResponse
    {
        return response()->json($this->options->all());
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->load(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories', 'reviews', 'seo', 'warranties']));
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = $this->catalog->create($request->validated());

        return (new ProductResource($product))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function update(UpdateProductRequest $request, Product $product): ProductResource
    {
        return new ProductResource(
            $this->catalog->update($product, $request->validated()),
        );
    }

    public function destroy(Product $product): Response
    {
        $this->catalog->delete($product);

        return response()->noContent();
    }

    public function restore(string $product): ProductResource
    {
        $row = Product::withTrashed()->findOrFail($product);
        $row->restore();

        return new ProductResource($row->fresh(['brand', 'category', 'variants.offers.seller', 'variants.offers.inventories', 'seo']));
    }

    public function forceDestroy(string $product): Response
    {
        $row = Product::withTrashed()->findOrFail($product);
        $row->forceDelete();

        return response()->noContent();
    }

    public function dalgaPreview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'max:200'],
            'category' => ['required', 'string', 'max:100'],
            'buy_sources' => ['sometimes', 'array', 'max:20'],
            'buy_sources.*' => ['string', 'max:80'],
            'sell_sources' => ['sometimes', 'array', 'max:20'],
            'sell_sources.*' => ['string', 'max:80'],
        ]);
        try {
            return response()->json(['data' => $this->pricing->productPreview(
                $data['reference'],
                $data['category'],
                $data['buy_sources'] ?? [],
                $data['sell_sources'] ?? [],
            )]);
        } catch (\RuntimeException $error) {
            throw ValidationException::withMessages(['provider' => $error->getMessage()]);
        } catch (ConnectionException $error) {
            report($error);
            throw ValidationException::withMessages(['provider' => 'ارتباط با سرویس قیمت‌گذاری برقرار نشد؛ دوباره تلاش کنید.']);
        }
    }

    public function bulkUpdate(BulkUpdateProductsRequest $request): JsonResponse
    {
        $updated = $this->bulkUpdate->execute(
            $request->validated('ids'),
            $request->validated('changes'),
        );

        return response()->json([
            'message' => 'تغییرات گروهی با موفقیت ذخیره شد.',
            'updated' => $updated,
        ]);
    }

    public function export(ProductExportRequest $request): Response
    {
        $query = $this->products->export($request->validated());
        $format = (string) ($request->validated('format') ?? 'xlsx');

        if ($format === 'xlsx' && class_exists(\ZipArchive::class)) {
            return $this->xlsx($query);
        }

        return $this->csv($query);
    }

    private function csv(Builder $query): Response
    {
        $filename = 'bartardigital-products-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($query): void {
            $output = fopen('php://output', 'wb');
            if ($output === false) {
                return;
            }

            // UTF-8 BOM makes Persian text open correctly in desktop Excel.
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, ['شناسه', 'نام محصول', 'SKU', 'دسته‌بندی', 'برند', 'وضعیت', 'تاریخ انتشار', 'آخرین بروزرسانی']);

            $query->chunkById(1000, function ($products) use ($output): void {
                foreach ($products as $product) {
                    fputcsv($output, [
                        $product->id,
                        $product->name,
                        $product->sku,
                        $product->category?->name,
                        $product->brand?->name,
                        $product->status,
                        $product->published_at?->toIso8601String(),
                        $product->updated_at?->toIso8601String(),
                    ]);
                }
                fflush($output);
            }, 'products.id', 'products.id');

            fclose($output);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
            'X-Export-Mode' => 'streamed-chunked',
            'X-Export-Format' => 'csv',
        ]);
    }

    private function xlsx(Builder $query): Response
    {
        $base = tempnam(storage_path('app'), 'products-export-');
        if ($base === false) {
            return $this->csv($query);
        }

        $sheet = $base.'.xml';
        $xlsx = $base.'.xlsx';
        $handle = fopen($sheet, 'wb');
        if ($handle === false) {
            @unlink($base);

            return $this->csv($query);
        }

        fwrite($handle, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>');
        $rowNumber = 1;
        $headers = ['شناسه', 'نام محصول', 'SKU', 'دسته‌بندی', 'برند', 'وضعیت', 'تاریخ انتشار', 'آخرین بروزرسانی'];
        fwrite($handle, $this->xlsxRow($rowNumber, $headers));

        $query->chunkById(1000, function ($products) use ($handle, &$rowNumber): void {
            foreach ($products as $product) {
                $rowNumber++;
                fwrite($handle, $this->xlsxRow($rowNumber, [
                    $product->id,
                    $product->name,
                    $product->sku,
                    $product->category?->name,
                    $product->brand?->name,
                    $product->status,
                    $product->published_at?->toIso8601String(),
                    $product->updated_at?->toIso8601String(),
                ]));
            }
            fflush($handle);
        }, 'products.id', 'products.id');

        fwrite($handle, '</sheetData></worksheet>');
        fclose($handle);

        $archive = new \ZipArchive;
        if ($archive->open($xlsx, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            @unlink($base);
            @unlink($sheet);

            return $this->csv($query);
        }

        $archive->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $archive->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $archive->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="محصولات" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $archive->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        $archive->addFile($sheet, 'xl/worksheets/sheet1.xml');
        $archive->close();
        @unlink($sheet);
        @unlink($base);

        $filename = 'bartardigital-products-'.now()->format('Ymd-His').'.xlsx';

        return response()->download($xlsx, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'X-Export-Mode' => 'streamed-xlsx',
            'X-Export-Format' => 'xlsx',
        ])->deleteFileAfterSend(true);
    }

    /**
     * @param  list<mixed>  $values
     */
    private function xlsxRow(int $number, array $values): string
    {
        $cells = [];
        foreach ($values as $index => $value) {
            $column = '';
            $position = $index + 1;
            while ($position > 0) {
                $remainder = ($position - 1) % 26;
                $column = chr(65 + $remainder).$column;
                $position = intdiv($position - 1, 26);
            }

            $text = htmlspecialchars((string) ($value ?? ''), ENT_XML1 | ENT_COMPAT, 'UTF-8');
            $cells[] = '<c r="'.$column.$number.'" t="inlineStr"><is><t>'.$text.'</t></is></c>';
        }

        return '<row r="'.$number.'">'.implode('', $cells).'</row>';
    }
}
