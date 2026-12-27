<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\Seo\SeoAnalyzer;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class SeoAnalyzerTest extends TestCase
{
    #[Test]
    public function it_returns_scores_and_actionable_checks(): void
    {
        $content = [
            'title' => 'راهنمای جامع خرید گوشی موبایل',
            'slug' => 'راهنمای-خرید-گوشی-موبایل',
            'content' => '<p>'
                .str_repeat('راهنمای خرید گوشی موبایل برای انتخاب بهتر. ', 150)
                .'</p><h2>پردازنده</h2><h2>دوربین</h2>'
                .'<a href="/products">محصولات</a>'
                .'<a href="https://example.com">منبع</a>',
        ];
        $seo = [
            'meta_title' => 'راهنمای جامع خرید گوشی موبایل در برتر دیجیتال',
            'meta_description' => str_repeat(
                'راهنمای خرید گوشی موبایل و مقایسه مشخصات فنی برای انتخاب آگاهانه. ',
                3,
            ),
            'focus_keyphrase' => 'راهنمای خرید گوشی موبایل',
        ];

        $result = (new SeoAnalyzer())->analyze($content, $seo);

        self::assertArrayHasKey('seo_score', $result);
        self::assertArrayHasKey('readability_score', $result);
        self::assertNotEmpty($result['checks']);
        self::assertGreaterThanOrEqual(0, $result['seo_score']);
        self::assertLessThanOrEqual(100, $result['seo_score']);
    }
}
