<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class SellerProductRequest extends Model
{
    use HasUlids;

    protected $fillable = ['seller_id','category_id','brand_id','approved_product_id','name','sku','short_description','description','thumbnail_path','gallery','attributes','variants','status','admin_note','reviewed_at'];
    protected function casts(): array { return ['gallery'=>'array','attributes'=>'array','variants'=>'array','reviewed_at'=>'datetime']; }
    public function seller(): BelongsTo { return $this->belongsTo(Seller::class); }
    public function category(): BelongsTo { return $this->belongsTo(ProductCategory::class, 'category_id'); }
    public function brand(): BelongsTo { return $this->belongsTo(Brand::class); }
    public function approvedProduct(): BelongsTo { return $this->belongsTo(Product::class, 'approved_product_id'); }
}
