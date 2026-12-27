<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\CmsContent;
use App\Models\CmsContentType;
use App\Models\CmsTaxonomy;
use App\Models\CmsTerm;
use App\Models\CmsTermTaxonomy;
use App\Models\User;
use Illuminate\Database\Seeder;

final class EditorialDemoSeeder extends Seeder
{
    public function run(): void
    {
        $author = User::query()->orderBy('created_at')->first();
        if (! $author) return;

        $categories = [
            'اخبار فناوری' => 'technology-news',
            'بررسی تخصصی' => 'expert-review',
            'راهنمای خرید' => 'buying-guide',
            'آموزش' => 'tutorial',
        ];
        $taxonomy = CmsTaxonomy::query()->where('key', 'category')->first();
        $terms = [];
        if ($taxonomy) {
            foreach ($categories as $name => $slug) {
                $term = CmsTerm::query()->firstOrCreate(['slug' => $slug], ['name' => $name]);
                $terms[$slug] = CmsTermTaxonomy::query()->firstOrCreate(['taxonomy_id' => $taxonomy->id, 'term_id' => $term->id], ['content_count' => 0]);
            }
        }

        $posts = [
            ['news','technology-news','هوش مصنوعی روی گوشی‌ها دقیقا چه چیزی را عوض می‌کند؟','هوش مصنوعی موبایلی از قابلیت نمایشی عبور کرده و حالا روی دوربین، جستجو، ترجمه و مدیریت انرژی اثر مستقیم دارد.'],
            ['review','expert-review','بررسی تجربه کار با یک پرچمدار؛ مهم‌تر از عددهای جدول مشخصات','در بررسی واقعی، کیفیت نمایشگر، پایداری عملکرد، دوربین در نور کم و دوام باتری مهم‌تر از اعداد تبلیغاتی هستند.'],
            ['buying-guide','buying-guide','راهنمای خرید گوشی؛ چطور بین دوربین، باتری و قدرت پردازشی تعادل بسازیم؟','بودجه را به نیاز واقعی وصل کنید و قبل از انتخاب، سه اولویت اصلی خود را مشخص کنید.'],
            ['post','tutorial','۷ تنظیم ساده برای افزایش عمر باتری گوشی بدون قربانی کردن تجربه کاربری','چند تغییر کوچک در نمایشگر، برنامه‌های پس‌زمینه و الگوی شارژ می‌تواند دوام باتری را بهتر کند.'],
            ['news','technology-news','نسل تازه نمایشگرهای OLED چه مزیتی برای استفاده روزمره دارند؟','روشنایی بهتر، مصرف کمتر و کنترل دقیق‌تر نرخ نوسازی، سه تغییر مهم پنل‌های جدید هستند.'],
            ['review','expert-review','هدفون بی‌سیم خوب را با چه معیارهایی باید سنجید؟','کیفیت میکروفون، پایداری اتصال و راحتی استفاده طولانی‌مدت به‌اندازه کیفیت صدا اهمیت دارند.'],
            ['buying-guide','buying-guide','لپ‌تاپ مناسب کار و دانشگاه؛ انتخاب منطقی به‌جای خرید گران‌تر','برای بیشتر کاربران، نمایشگر مناسب، حافظه کافی و باتری خوب از پردازنده رده‌بالا ارزش بیشتری دارند.'],
            ['post','tutorial','چطور از اطلاعات گوشی قبل از تعویض یا فروش نسخه پشتیبان کامل بگیریم؟','یک چک‌لیست مرحله‌به‌مرحله برای عکس‌ها، پیام‌ها، حساب‌ها، رمزها و احراز هویت دو مرحله‌ای.'],
            ['news','technology-news','Wi-Fi 7 برای کاربر عادی چه زمانی واقعا مهم می‌شود؟','سرعت اسمی تنها بخش ماجرا نیست؛ تأخیر کمتر و مدیریت بهتر چند دستگاه مزیت اصلی نسل جدید است.'],
            ['buying-guide','buying-guide','راهنمای انتخاب ساعت هوشمند؛ سلامت، ورزش یا فقط اعلان‌ها؟','قبل از خرید مشخص کنید کدام سنسورها و کدام اکوسیستم برای شما واقعا کاربرد دارد.'],
        ];

        foreach ($posts as $index => [$typeKey, $categorySlug, $title, $excerpt]) {
            $type = CmsContentType::query()->where('key', $typeKey)->first() ?? CmsContentType::query()->where('key', 'post')->first();
            if (! $type) continue;
            $slug = 'mag-'.$typeKey.'-'.($index + 1);
            $content = CmsContent::withTrashed()->firstOrCreate(
                ['content_type_id' => $type->id, 'slug' => $slug],
                [
                    'author_id' => $author->id,
                    'title' => $title,
                    'excerpt' => $excerpt,
                    'content' => '<p>'.$excerpt.'</p><h2>چرا این موضوع مهم است؟</h2><p>انتخاب خوب زمانی اتفاق می‌افتد که مشخصات فنی به تجربه واقعی ترجمه شوند. در این مطلب نکته‌های کاربردی را بدون پیچیده‌گویی مرور می‌کنیم.</p><h2>نکته‌های کلیدی</h2><ul><li>اول نیاز واقعی را مشخص کنید.</li><li>تجربه استفاده روزمره را در کنار مشخصات فنی بسنجید.</li><li>هزینه مالکیت و خدمات پس از خرید را فراموش نکنید.</li></ul><h2>جمع‌بندی</h2><p>هدف مجله برتر دیجیتال این است که تصمیم خرید و استفاده از فناوری را روشن‌تر، سریع‌تر و منطقی‌تر کند.</p>',
                    'status' => 'published', 'visibility' => 'public', 'comment_status' => 'open',
                    'allow_indexing' => true, 'published_at' => now()->subDays($index)->subHours($index),
                ],
            );
            if ($content->wasRecentlyCreated && isset($terms[$categorySlug])) $content->terms()->syncWithoutDetaching([$terms[$categorySlug]->id => ['position' => 0]]);
        }

        foreach ($terms as $termTaxonomy) {
            $termTaxonomy->update(['content_count' => \Illuminate\Support\Facades\DB::table('cms_content_terms')->where('term_taxonomy_id', $termTaxonomy->id)->count()]);
        }
    }
}
