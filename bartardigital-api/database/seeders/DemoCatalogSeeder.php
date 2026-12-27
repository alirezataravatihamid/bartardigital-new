<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductAnswer;
use App\Models\ProductCategory;
use App\Models\ProductPriceHistory;
use App\Models\ProductQuestion;
use App\Models\ProductReview;
use App\Models\ProductVariant;
use App\Models\Seller;
use App\Models\SellerOffer;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

final class DemoCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $mainSeller = Seller::query()->firstOrCreate(
            ['slug' => 'bartardigital'],
            ['name' => 'فروشگاه برتر دیجیتال', 'legal_name' => 'برتر دیجیتال', 'status' => 'active', 'commission_rate' => 0],
        );
        $partnerSeller = Seller::query()->firstOrCreate(
            ['slug' => 'digital-plus'],
            ['name' => 'دیجیتال پلاس', 'legal_name' => 'دیجیتال پلاس ایرانیان', 'status' => 'active', 'commission_rate' => 7.5],
        );
        $mainSeller->update([
            'logo_path' => '/theme/logo.svg',
            'rating_average' => 4.9,
            'rating_count' => 1834,
            'satisfaction_rate' => 99.1,
            'on_time_delivery_rate' => 98.4,
            'successful_orders' => 8420,
            'performance_badge' => 'عملکرد عالی',
        ]);
        $partnerSeller->update([
            'rating_average' => 4.6,
            'rating_count' => 476,
            'satisfaction_rate' => 95.3,
            'on_time_delivery_rate' => 93.8,
            'successful_orders' => 1960,
            'performance_badge' => 'عملکرد خوب',
        ]);
        $mainWarehouse = Warehouse::query()->firstOrCreate(['seller_id' => $mainSeller->id, 'code' => 'MAIN'], ['name' => 'انبار مرکزی', 'address' => ['city' => 'تهران'], 'is_active' => true]);
        $partnerWarehouse = Warehouse::query()->firstOrCreate(['seller_id' => $partnerSeller->id, 'code' => 'DP-01'], ['name' => 'انبار دیجیتال پلاس', 'address' => ['city' => 'کرج'], 'is_active' => true]);

        $categories = [];
        foreach ([
            ['موبایل', 'mobile'], ['لپ‌تاپ', 'laptop'], ['تبلت', 'tablet'], ['تلویزیون', 'television'],
            ['ساعت هوشمند', 'smart-watch'], ['هدفون و هندزفری', 'headphone'], ['اسپیکر', 'speaker'], ['کنسول بازی', 'gaming'],
            ['لوازم جانبی', 'accessories'],
        ] as [$name, $slug]) {
            $categories[$slug] = ProductCategory::query()->firstOrCreate(['slug' => $slug], [
                'name' => $name,
                'description' => "خرید و بررسی {$name} با قیمت و موجودی به‌روز",
                'seo_content_top' => "<p>محصولات {$name} را از نظر قیمت، مشخصات، فروشنده و امتیاز کاربران مقایسه کنید.</p>",
                'seo_content_bottom' => "<h2>راهنمای خرید {$name}</h2><p>پیش از خرید، گارانتی، اصالت، زمان ارسال و شرایط مرجوعی را بررسی کنید.</p>",
                'position' => count($categories) + 1,
                'is_active' => true,
            ]);
        }

        $brands = [];
        foreach ([
            ['اپل', 'apple'], ['سامسونگ', 'samsung'], ['شیائومی', 'xiaomi'], ['ایسوس', 'asus'], ['لنوو', 'lenovo'],
            ['سونی', 'sony'], ['جی‌بی‌ال', 'jbl'], ['هارمن کاردن', 'harman-kardon'], ['آنر', 'honor'], ['ریلمی', 'realme'],
        ] as [$name, $slug]) {
            $brands[$slug] = Brand::query()->firstOrCreate(['slug' => $slug], ['name' => $name, 'description' => "محصولات اصلی {$name}", 'is_active' => true]);
        }

        $rows = [
            ['گوشی اپل iPhone 16 Pro Max ظرفیت 256 گیگابایت', 'iphone-16-pro-max-256', 'mobile', 'apple', 1, 98500000, 104900000, true, ['رنگ' => 'تیتانیوم طبیعی', 'حافظه' => '256GB', 'نمایشگر' => '6.9 اینچ OLED']],
            ['گوشی سامسونگ Galaxy S25 Ultra ظرفیت 256 گیگابایت', 'galaxy-s25-ultra-256', 'mobile', 'samsung', 2, 74900000, 78900000, true, ['رنگ' => 'خاکستری', 'حافظه' => '256GB', 'دوربین' => '200 مگاپیکسل']],
            ['گوشی شیائومی 14T Pro ظرفیت 512 گیگابایت', 'xiaomi-14t-pro-512', 'mobile', 'xiaomi', 3, 42900000, 45900000, true, ['رنگ' => 'مشکی', 'حافظه' => '512GB', 'شارژ' => '120 وات']],
            ['لپ‌تاپ ASUS TUF Gaming A15', 'asus-tuf-a15', 'laptop', 'asus', 4, 67900000, 71900000, true, ['رم' => '16GB', 'حافظه' => '1TB SSD', 'گرافیک' => 'RTX 4060']],
            ['ساعت هوشمند Apple Watch Series 10', 'apple-watch-series-10', 'smart-watch', 'apple', 5, 28900000, 30900000, true, ['سایز' => '46mm', 'رنگ' => 'Jet Black', 'GPS' => 'دارد']],
            ['هدفون بی‌سیم Samsung Galaxy Buds3 Pro', 'galaxy-buds3-pro', 'headphone', 'samsung', 6, 11900000, 12900000, false, ['رنگ' => 'سفید', 'حذف نویز' => 'فعال']],
            ['گوشی سامسونگ Galaxy A56 ظرفیت 256 گیگابایت', 'galaxy-a56-256', 'mobile', 'samsung', 7, 26400000, 27900000, false, ['رنگ' => 'گرافیتی', 'حافظه' => '256GB', 'شبکه' => '5G']],
            ['گوشی شیائومی Redmi Note 14 Pro', 'redmi-note-14-pro', 'mobile', 'xiaomi', 8, 21900000, 23900000, false, ['رنگ' => 'بنفش', 'حافظه' => '256GB', 'دوربین' => '200 مگاپیکسل']],
            ['تبلت Samsung Galaxy Tab S10 Plus', 'galaxy-tab-s10-plus', 'tablet', 'samsung', 9, 58900000, 61900000, true, ['نمایشگر' => '12.4 اینچ', 'حافظه' => '256GB', 'قلم' => 'S Pen']],
            ['تلویزیون هوشمند Sony Bravia 65 اینچ', 'sony-bravia-65', 'television', 'sony', 10, 87200000, 92500000, false, ['اندازه' => '65 اینچ', 'رزولوشن' => '4K', 'سیستم عامل' => 'Google TV']],
            ['اسپیکر قابل حمل JBL Flip 6', 'jbl-flip-6', 'speaker', 'jbl', 1, 8900000, 9900000, true, ['ضد آب' => 'IP67', 'رنگ' => 'مشکی', 'باتری' => '12 ساعت']],
            ['اسپیکر Harman Kardon Aura Studio 4', 'harman-kardon-aura-studio-4', 'speaker', 'harman-kardon', 2, 23500000, 24900000, false, ['توان' => '130 وات', 'نورپردازی' => 'دارد']],
            ['کنسول PlayStation 5 Slim Standard', 'playstation-5-slim-standard', 'gaming', 'sony', 3, 46500000, 48900000, true, ['حافظه' => '1TB', 'نسخه' => 'دیسک‌خور']],
            ['لپ‌تاپ Lenovo LOQ 15IRX9', 'lenovo-loq-15irx9', 'laptop', 'lenovo', 4, 72500000, 75900000, false, ['رم' => '24GB', 'حافظه' => '1TB SSD', 'گرافیک' => 'RTX 4060']],
            ['گوشی Honor 200 Pro', 'honor-200-pro', 'mobile', 'honor', 5, 38500000, 40900000, false, ['حافظه' => '512GB', 'رم' => '12GB', 'رنگ' => 'سبز']],
            ['پاوربانک شیائومی 20000 میلی‌آمپر', 'xiaomi-powerbank-20000', 'accessories', 'xiaomi', 6, 2450000, 2790000, false, ['ظرفیت' => '20000mAh', 'توان' => '33W']],
            ['شارژر سریع Samsung 45W', 'samsung-charger-45w', 'accessories', 'samsung', 7, 3250000, 3590000, false, ['توان' => '45W', 'درگاه' => 'USB-C']],
            ['هندزفری Apple AirPods Pro 2 USB-C', 'airpods-pro-2-usbc', 'headphone', 'apple', 8, 16800000, 17900000, true, ['حذف نویز' => 'فعال', 'درگاه' => 'USB-C']],
            ['گوشی کارکرده Apple iPhone 13 ظرفیت 128 گیگابایت', 'used-iphone-13-128', 'mobile', 'apple', 9, 31800000, 33900000, true, ['رنگ' => 'آبی', 'حافظه' => '128GB', 'سلامت باتری' => '۸۸ درصد']],
            ['گوشی کارکرده Samsung Galaxy S23 ظرفیت 256 گیگابایت', 'used-galaxy-s23-256', 'mobile', 'samsung', 10, 34200000, 36500000, false, ['رنگ' => 'مشکی', 'حافظه' => '256GB', 'وضعیت ظاهری' => 'در حد نو']],
            ['تبلت کارکرده Apple iPad Air 5 ظرفیت 64 گیگابایت', 'used-ipad-air-5-64', 'tablet', 'apple', 1, 28600000, 30500000, false, ['رنگ' => 'خاکستری', 'حافظه' => '64GB', 'مهلت تست' => '۷ روز']],
            ['لپ‌تاپ کارکرده Lenovo ThinkPad E14', 'used-lenovo-thinkpad-e14', 'laptop', 'lenovo', 2, 27900000, 29900000, false, ['رم' => '16GB', 'حافظه' => '512GB SSD', 'گرید' => 'A']],
            ['ساعت هوشمند Samsung Galaxy Watch 7', 'galaxy-watch-7', 'smart-watch', 'samsung', 3, 14800000, 15900000, false, ['سایز' => '44mm', 'رنگ' => 'سبز', 'GPS' => 'دارد']],
            ['هدفون بی‌سیم JBL Tune 770NC', 'jbl-tune-770nc', 'headphone', 'jbl', 4, 6750000, 7290000, false, ['رنگ' => 'مشکی', 'حذف نویز' => 'فعال', 'باتری' => '۷۰ ساعت']],
            ['دسته بازی Sony DualSense', 'sony-dualsense-controller', 'gaming', 'sony', 5, 6650000, 7150000, false, ['رنگ' => 'سفید', 'اتصال' => 'بی‌سیم']],
            ['اسپیکر بلوتوثی JBL Charge 5', 'jbl-charge-5', 'speaker', 'jbl', 6, 12400000, 13500000, true, ['رنگ' => 'مشکی', 'ضد آب' => 'IP67', 'باتری' => '۲۰ ساعت']],
            ['کابل USB-C انکر مدل PowerLine III', 'anker-powerline-iii-usbc', 'accessories', 'jbl', 7, 890000, 1090000, false, ['طول' => '۱٫۸ متر', 'توان' => '۱۰۰ وات']],
            ['تلویزیون Samsung Crystal UHD سایز 55 اینچ', 'samsung-crystal-uhd-55', 'television', 'samsung', 8, 48900000, 51900000, false, ['اندازه' => '۵۵ اینچ', 'رزولوشن' => '4K', 'سیستم عامل' => 'Tizen']],
        ];

        $usedProducts = [
            'used-iphone-13-128',
            'used-galaxy-s23-256',
            'used-ipad-air-5-64',
            'used-lenovo-thinkpad-e14',
        ];

        foreach ($rows as $index => [$name, $slug, $category, $brand, $image, $price, $compare, $featured, $attributes]) {
            $product = Product::query()->updateOrCreate(['slug' => $slug], [
                'category_id' => $categories[$category]->id,
                'brand_id' => $brands[$brand]->id,
                'name' => $name,
                'sku' => strtoupper(str_replace('-', '_', $slug)),
                'product_type' => 'variable',
                'short_description' => 'محصول تستی کامل برای بررسی قیمت، چندفروشندگی، فروش ویژه، مقایسه، نمودار قیمت و تجربه صفحه محصول.',
                'description' => '<h2>معرفی محصول</h2><p>این محصول برای ارزیابی کامل فروشگاه ایجاد شده و تمام جریان‌های اصلی خرید را نمایش می‌دهد.</p><h3>طراحی و کیفیت</h3><p>اطلاعات واقعی فروشگاه باید از پنل مدیریت تکمیل شود.</p>',
                'expert_review' => '<h2>جمع‌بندی تخصصی</h2><p>ترکیبی از کیفیت ساخت، امکانات و تجربه کاربری مناسب؛ پیش از خرید، نسخه، گارانتی و فروشنده را مقایسه کنید.</p><blockquote>امتیاز نهایی باید بر اساس تجربه واقعی کاربران فروشگاه به‌روزرسانی شود.</blockquote>',
                'highlights' => array_map(fn ($key, $value) => "{$key}: {$value}", array_keys($attributes), array_values($attributes)),
                'faq' => [
                    ['question' => 'آیا کالا اصل است؟', 'answer' => 'بله، این پیشنهاد با ضمانت اصالت کالا عرضه می‌شود.'],
                    ['question' => 'امکان مرجوعی وجود دارد؟', 'answer' => 'طبق شرایط مرجوعی و سلامت فیزیکی فروشگاه امکان بررسی درخواست وجود دارد.'],
                ],
                'custom_tabs' => [['title' => 'راهنمای انتخاب نسخه', 'content' => '<p>نسخه مناسب را بر اساس حافظه، رنگ و نوع گارانتی انتخاب کنید.</p>']],
                'video_urls' => [],
                'thumbnail_path' => sprintf('http://127.0.0.1:8000/demo/products/%02d.jpg', $image),
                'gallery' => [
                    sprintf('http://127.0.0.1:8000/demo/products/%02d.jpg', $image),
                    sprintf('http://127.0.0.1:8000/demo/products/%02d.jpg', (($image + 2 - 1) % 10) + 1),
                ],
                'specifications' => $attributes,
                'attributes' => $attributes,
                'badge_text' => in_array($slug, $usedProducts, true) ? 'کارکرده کارشناسی‌شده' : ($featured ? 'پیشنهاد ویژه' : null),
                'authenticity' => in_array($slug, $usedProducts, true) ? 'used' : 'original',
                'return_policy' => '۷ روز ضمانت بازگشت طبق شرایط فروشگاه',
                'status' => 'published',
                'is_featured' => $featured,
                'allow_reviews' => true,
                'sale_starts_at' => $compare ? now()->subDays(2) : null,
                'sale_ends_at' => $compare ? now()->addDays(12) : null,
                'sale_countdown_enabled' => $compare ? ($index % 2 === 0) : false,
                'published_at' => now()->subDays(count($rows) - $index),
            ]);

            $variantSpecs = [
                ['name' => implode(' - ', array_slice(array_values($attributes), 0, 2)), 'attributes' => $attributes, 'price_delta' => 0, 'stock' => 12 + ($index % 18)],
            ];
            if (in_array($category, ['mobile', 'tablet'], true)) {
                $colors = ['مشکی', 'سفید', 'آبی'];
                $memories = ['128GB', '256GB'];
                $variantSpecs = [];
                foreach ($colors as $colorIndex => $color) {
                    foreach ($memories as $memoryIndex => $memory) {
                        $variantAttributes = array_merge($attributes, ['رنگ' => $color, 'حافظه' => $memory]);
                        $variantSpecs[] = [
                            'name' => $color.' - '.$memory,
                            'attributes' => $variantAttributes,
                            'price_delta' => ($colorIndex * 250000) + ($memoryIndex * 2400000),
                            'stock' => max(2, 14 - ($colorIndex * 2) - $memoryIndex),
                        ];
                    }
                }
            } elseif ($category === 'laptop') {
                $variantSpecs = [
                    ['name' => '16GB - 512GB SSD', 'attributes' => array_merge($attributes, ['رم' => '16GB', 'حافظه' => '512GB SSD']), 'price_delta' => 0, 'stock' => 9],
                    ['name' => '24GB - 1TB SSD', 'attributes' => array_merge($attributes, ['رم' => '24GB', 'حافظه' => '1TB SSD']), 'price_delta' => 6500000, 'stock' => 5],
                ];
            }

            $variant = null;
            $mainOffer = null;
            foreach ($variantSpecs as $variantIndex => $spec) {
                $variantSku = 'VAR-'.strtoupper(Str::slug($slug)).'-'.($variantIndex + 1);
                $currentVariant = ProductVariant::query()->updateOrCreate(
                    ['product_id' => $product->id, 'sku' => $variantSku],
                    ['name' => $spec['name'], 'attributes' => $spec['attributes'], 'image_path' => $product->thumbnail_path, 'weight_grams' => $category === 'laptop' ? 2200 : 350, 'is_active' => true],
                );
                $variantPrice = $price + $spec['price_delta'];
                $variantCompare = $compare ? $compare + $spec['price_delta'] : null;
                $currentMainOffer = SellerOffer::query()->updateOrCreate(
                    ['seller_id' => $mainSeller->id, 'variant_id' => $currentVariant->id],
                    ['seller_sku' => 'SELL-'.strtoupper(Str::slug($slug)).'-'.($variantIndex + 1), 'price' => $variantPrice, 'compare_at_price' => $variantCompare, 'warranty' => null, 'status' => 'active', 'lead_time_days' => $index % 3],
                );
                Inventory::query()->updateOrCreate(['offer_id' => $currentMainOffer->id, 'warehouse_id' => $mainWarehouse->id], ['quantity' => $spec['stock'], 'reserved_quantity' => $variantIndex % 2, 'low_stock_threshold' => 3]);

                if ($index < 8) {
                    $partnerOffer = SellerOffer::query()->updateOrCreate(
                        ['seller_id' => $partnerSeller->id, 'variant_id' => $currentVariant->id],
                        ['seller_sku' => 'DP-'.strtoupper(Str::slug($slug)).'-'.($variantIndex + 1), 'price' => $variantPrice + 350000, 'compare_at_price' => $variantCompare, 'warranty' => null, 'status' => 'active', 'lead_time_days' => 2],
                    );
                    Inventory::query()->updateOrCreate(['offer_id' => $partnerOffer->id, 'warehouse_id' => $partnerWarehouse->id], ['quantity' => max(2, $spec['stock'] - 4), 'reserved_quantity' => 0, 'low_stock_threshold' => 2]);
                }

                if ($variantIndex === 0) {
                    $variant = $currentVariant;
                    $mainOffer = $currentMainOffer;
                }
            }

            foreach (range(5, 0) as $monthsAgo) {
                ProductPriceHistory::query()->firstOrCreate([
                    'product_id' => $product->id,
                    'offer_id' => $mainOffer->id,
                    'captured_at' => now()->subMonths($monthsAgo)->startOfMonth(),
                ], [
                    'variant_id' => $variant->id,
                    'price' => max(100000, $price + (($monthsAgo - 2) * 250000)),
                    'compare_at_price' => $compare,
                    'stock' => 10 + $monthsAgo,
                ]);
            }

            foreach ([
                ['کاربر خریدار', 5, 'خرید رضایت‌بخش', 'کیفیت و بسته‌بندی مناسب بود و سفارش سریع رسید.', ['ارسال سریع', 'بسته‌بندی خوب'], ['قیمت می‌توانست کمتر باشد']],
                ['مهدی', 4, 'ارزش خرید دارد', 'قبل از خرید فروشنده‌ها را مقایسه کردم و گزینه مناسب را انتخاب کردم.', ['کیفیت ساخت'], []],
            ] as [$author, $rating, $title, $body, $pros, $cons]) {
                ProductReview::query()->firstOrCreate(['product_id' => $product->id, 'author_name' => $author, 'title' => $title], [
                    'rating' => $rating, 'body' => $body, 'status' => 'approved', 'is_verified_purchase' => $author === 'کاربر خریدار', 'pros' => $pros, 'cons' => $cons,
                ]);
            }

            $question = ProductQuestion::query()->firstOrCreate(['product_id' => $product->id, 'body' => 'این کالا با چه گارانتی و چه مدت زمان ارسال می‌شود؟'], [
                'author_name' => 'علی', 'status' => 'approved', 'is_answered' => true,
            ]);
            ProductAnswer::query()->firstOrCreate(['question_id' => $question->id, 'body' => 'گارانتی و زمان ارسال هر پیشنهاد کنار نام فروشنده نمایش داده شده است.'], [
                'author_name' => 'پشتیبانی برتر دیجیتال', 'status' => 'approved', 'is_official' => true,
            ]);
        }
    }
}
