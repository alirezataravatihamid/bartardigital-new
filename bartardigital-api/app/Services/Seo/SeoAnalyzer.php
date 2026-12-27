<?php

declare(strict_types=1);

namespace App\Services\Seo;

final class SeoAnalyzer
{
    public const VERSION = '2.0.0';

    /** @param array<string,mixed> $content @param array<string,mixed> $seo @return array<string,mixed> */
    public function analyze(array $content, array $seo): array
    {
        $type = (string) ($content['type'] ?? 'post');
        $title = trim((string) ($seo['meta_title'] ?? $seo['title'] ?? $content['title'] ?? ''));
        $description = trim((string) ($seo['meta_description'] ?? $seo['description'] ?? $content['excerpt'] ?? ''));
        $keyphrase = trim((string) ($seo['focus_keyphrase'] ?? ''));
        $slug = trim((string) ($content['slug'] ?? ''));
        $html = (string) ($content['content'] ?? '');
        $text = $this->plainText($html);
        $words = $this->words($text);
        $wordCount = count($words);
        $checks = [];

        $minimumWords = match ($type) {
            'product' => 250,
            'category', 'brand' => 400,
            'page' => 450,
            default => 800,
        };

        $this->check($checks, 'title_exists', $title !== '', 6, 'عنوان سئو نوشته شده است.', 'عنوان سئو خالی است.', 'seo');
        $this->rangeCheck($checks, 'title_length', mb_strlen($title), 35, 60, 10, 'طول عنوان سئو مناسب است.', 'عنوان سئو بهتر است بین ۳۵ تا ۶۰ نویسه باشد.', 'seo');
        $this->check($checks, 'description_exists', $description !== '', 5, 'توضیحات متا نوشته شده است.', 'توضیحات متا خالی است.', 'seo');
        $this->rangeCheck($checks, 'description_length', mb_strlen($description), 120, 160, 10, 'طول توضیحات متا مناسب است.', 'توضیحات متا بهتر است بین ۱۲۰ تا ۱۶۰ نویسه باشد.', 'seo');
        $this->check($checks, 'slug_length', mb_strlen($slug) > 0 && mb_strlen($slug) <= 75, 4, 'نامک کوتاه و خواناست.', 'نامک را کوتاه‌تر و توصیفی‌تر کنید.', 'seo');
        $this->check($checks, 'content_length', $wordCount >= $minimumWords, 10, 'حجم محتوا برای این نوع صفحه مناسب است.', "برای این نوع صفحه حداقل {$minimumWords} واژه پیشنهاد می‌شود.", 'readability', ['minimum' => $minimumWords]);
        $this->check($checks, 'keyphrase_defined', $keyphrase !== '', 6, 'عبارت کلیدی اصلی تعیین شده است.', 'عبارت کلیدی اصلی تعیین نشده است.', 'seo');

        $headings = $this->headings($html);
        $images = $this->images($html);
        $links = $this->links($html);

        if ($keyphrase !== '') {
            $this->appendKeyphraseChecks($checks, $title, $description, $slug, $text, $headings, $keyphrase, $wordCount);
        }

        $this->check($checks, 'single_h1', $headings['h1'] === 0, 3, 'داخل محتوا H1 اضافه وجود ندارد.', 'عنوان صفحه H1 است؛ داخل ادیتور از H2 به بعد استفاده کنید.', 'structure');
        $this->check($checks, 'subheadings', $headings['total'] >= max(2, (int) floor($wordCount / 350)), 7, 'محتوا به بخش‌های خوانا تقسیم شده است.', 'برای خوانایی از زیرعنوان‌های بیشتری استفاده کنید.', 'structure');
        $this->check($checks, 'heading_hierarchy', $headings['skips'] === 0, 4, 'ترتیب سرفصل‌ها درست است.', 'در ترتیب H2، H3 و H4 پرش وجود دارد.', 'structure');
        $this->check($checks, 'internal_links', $links['internal'] >= 1 || $type === 'product', 6, 'لینک داخلی وجود دارد.', 'حداقل یک لینک داخلی مرتبط اضافه کنید.', 'links');
        $this->check($checks, 'external_links', $links['external'] >= 1 || in_array($type, ['product', 'category', 'brand'], true), 3, 'منبع خارجی معتبر وجود دارد.', 'در محتوای آموزشی، یک منبع خارجی معتبر اضافه کنید.', 'links');
        $this->check($checks, 'unsafe_blank_links', $links['unsafe_blank'] === 0, 2, 'لینک‌های پنجره جدید امن هستند.', 'برای لینک‌های target=_blank مقدار rel="noopener" بگذارید.', 'technical');
        $this->check($checks, 'image_alt', $images['total'] === 0 || $images['with_alt'] === $images['total'], 8, 'تمام تصاویر متن جایگزین دارند.', 'برای همه تصاویر متن جایگزین دقیق بنویسید.', 'media', ['total' => $images['total'], 'with_alt' => $images['with_alt']]);
        $this->check($checks, 'image_dimensions', $images['total'] === 0 || $images['with_dimensions'] === $images['total'], 3, 'ابعاد تصاویر مشخص شده است.', 'برای کاهش جابه‌جایی صفحه، width و height تصاویر را مشخص کنید.', 'performance');
        $this->check($checks, 'canonical', ! empty($seo['canonical_url']) || empty($seo['canonical_required']), 3, 'Canonical مشخص است یا خودارجاعی خواهد بود.', 'Canonical این صفحه را تعیین کنید.', 'technical');
        $this->check($checks, 'open_graph', ! empty($seo['og_title']) && ! empty($seo['og_description']), 3, 'اطلاعات شبکه اجتماعی تکمیل شده است.', 'عنوان و توضیحات Open Graph را تکمیل کنید.', 'social');
        $this->check($checks, 'schema', ! empty($seo['schema_type']), 4, 'نوع Schema تعیین شده است.', 'نوع Schema را تعیین کنید.', 'schema');

        $readability = $this->readability($text, $html, $wordCount);
        $this->check($checks, 'sentence_length', $readability['average_sentence_words'] <= 24, 6, 'میانگین طول جمله مناسب است.', 'جمله‌ها را کوتاه‌تر کنید.', 'readability');
        $this->check($checks, 'long_sentence_ratio', $readability['long_sentence_ratio'] <= 25, 5, 'تعداد جمله‌های طولانی کنترل شده است.', 'بیش از ۲۵٪ جمله‌ها طولانی‌اند.', 'readability', ['ratio' => $readability['long_sentence_ratio']]);
        $this->check($checks, 'paragraph_length', $readability['average_paragraph_words'] <= 120, 5, 'پاراگراف‌ها کوتاه و خوانا هستند.', 'پاراگراف‌های طولانی را تقسیم کنید.', 'readability');
        $this->check($checks, 'transition_words', $wordCount < 200 || $readability['transition_ratio'] >= 5, 3, 'از واژه‌های پیوندی استفاده شده است.', 'برای پیوستگی متن از واژه‌هایی مانند «بنابراین»، «همچنین» و «در نتیجه» استفاده کنید.', 'readability');
        $this->check($checks, 'passive_voice', $readability['passive_ratio'] <= 15, 3, 'جمله‌های مجهول محدود هستند.', 'تا حد ممکن جمله‌ها را معلوم و مستقیم بنویسید.', 'readability');
        $this->check($checks, 'duplicate_phrases', $readability['duplicate_ratio'] <= 8, 2, 'تکرار عبارت‌ها طبیعی است.', 'برخی عبارت‌ها بیش از حد تکرار شده‌اند.', 'readability');

        $seoScore = $this->score($checks, ['readability']);
        $readabilityScore = $this->score($checks, ['seo', 'social', 'schema', 'technical', 'links', 'media', 'performance', 'structure']);

        return [
            'seo_score' => $seoScore,
            'readability_score' => $readabilityScore,
            'overall_score' => (int) round(($seoScore * .65) + ($readabilityScore * .35)),
            'grade' => $this->grade((int) round(($seoScore * .65) + ($readabilityScore * .35))),
            'checks' => $checks,
            'recommendations' => collect($checks)->where('passed', false)->sortByDesc('weight')->take(10)->values()->all(),
            'statistics' => [
                'word_count' => $wordCount,
                'title_length' => mb_strlen($title),
                'description_length' => mb_strlen($description),
                'slug_length' => mb_strlen($slug),
                'headings' => $headings,
                'images' => $images,
                'links' => $links,
                ...$readability,
            ],
            'analyzer_version' => self::VERSION,
        ];
    }

    /** @param list<array<string,mixed>> $checks */
    private function appendKeyphraseChecks(array &$checks, string $title, string $description, string $slug, string $text, array $headings, string $keyphrase, int $wordCount): void
    {
        $needle = mb_strtolower($keyphrase);
        $normalizedSlug = mb_strtolower(str_replace(['-', '_'], ' ', $slug));
        $lowerText = mb_strtolower($text);
        $this->check($checks, 'keyphrase_in_title', str_contains(mb_strtolower($title), $needle), 10, 'عبارت کلیدی در عنوان سئو است.', 'عبارت کلیدی را در عنوان سئو قرار دهید.', 'keyphrase');
        $this->check($checks, 'keyphrase_title_beginning', mb_strpos(mb_strtolower($title), $needle) !== false && mb_strpos(mb_strtolower($title), $needle) <= 25, 4, 'عبارت کلیدی نزدیک ابتدای عنوان است.', 'عبارت کلیدی را به ابتدای عنوان نزدیک‌تر کنید.', 'keyphrase');
        $this->check($checks, 'keyphrase_in_description', str_contains(mb_strtolower($description), $needle), 7, 'عبارت کلیدی در توضیحات متا است.', 'عبارت کلیدی را طبیعی در توضیحات متا استفاده کنید.', 'keyphrase');
        $this->check($checks, 'keyphrase_in_slug', str_contains($normalizedSlug, $needle), 7, 'عبارت کلیدی در نامک است.', 'عبارت کلیدی را کوتاه و طبیعی در نامک بیاورید.', 'keyphrase');
        $intro = mb_substr($lowerText, 0, max(300, (int) (mb_strlen($lowerText) * .12)));
        $this->check($checks, 'keyphrase_in_intro', str_contains($intro, $needle), 8, 'عبارت کلیدی در مقدمه است.', 'عبارت کلیدی را در پاراگراف آغازین بیاورید.', 'keyphrase');
        $headingText = mb_strtolower(implode(' ', $headings['texts']));
        $this->check($checks, 'keyphrase_in_subheading', str_contains($headingText, $needle), 5, 'عبارت کلیدی در یک زیرعنوان است.', 'عبارت کلیدی یا مترادف آن را در یک زیرعنوان استفاده کنید.', 'keyphrase');
        $occurrences = substr_count($lowerText, $needle);
        $density = $wordCount > 0 ? ($occurrences / $wordCount) * 100 : 0.0;
        $this->check($checks, 'keyphrase_density', $density >= .3 && $density <= 2.5, 8, 'چگالی عبارت کلیدی طبیعی است.', 'چگالی عبارت کلیدی باید حدود ۰٫۳ تا ۲٫۵ درصد باشد.', 'keyphrase', ['density' => round($density, 2), 'occurrences' => $occurrences]);
    }

    /** @return array<string,mixed> */
    private function readability(string $text, string $html, int $wordCount): array
    {
        $sentences = preg_split('/[.!؟؛]+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $paragraphs = preg_split('/<\/p>|<br\s*\/?>|\n{2,}/iu', $html, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $sentenceCounts = array_map(fn ($item) => count($this->words(trim(strip_tags($item)))), $sentences);
        $long = count(array_filter($sentenceCounts, fn ($count) => $count > 25));
        $transitionWords = ['بنابراین', 'همچنین', 'اما', 'اگرچه', 'در نتیجه', 'به همین دلیل', 'از طرفی', 'برای مثال', 'در واقع', 'سپس', 'ابتدا', 'در نهایت'];
        $transitions = 0;
        foreach ($transitionWords as $word) $transitions += substr_count($text, $word);
        $passive = preg_match_all('/(?:شده|می‌شود|گردید|می‌گردد|خواهد شد|شده است)/u', $text) ?: 0;
        $bigrams = [];
        $words = $this->words(mb_strtolower($text));
        for ($i = 0; $i < count($words) - 1; $i++) {
            $pair = $words[$i].' '.$words[$i + 1];
            $bigrams[$pair] = ($bigrams[$pair] ?? 0) + 1;
        }
        $duplicates = array_sum(array_map(fn ($count) => $count > 3 ? $count - 3 : 0, $bigrams));
        return [
            'average_sentence_words' => round($sentences === [] ? 0 : $wordCount / count($sentences), 1),
            'average_paragraph_words' => round($paragraphs === [] ? 0 : $wordCount / count($paragraphs), 1),
            'long_sentence_ratio' => round($sentences === [] ? 0 : ($long / count($sentences)) * 100, 1),
            'transition_ratio' => round($wordCount === 0 ? 0 : ($transitions / max(1, count($sentences))) * 100, 1),
            'passive_ratio' => round($sentences === [] ? 0 : ($passive / count($sentences)) * 100, 1),
            'duplicate_ratio' => round($wordCount === 0 ? 0 : ($duplicates / $wordCount) * 100, 1),
            'sentences' => count($sentences),
            'paragraphs' => count($paragraphs),
        ];
    }

    /** @return array{h1:int,h2:int,h3:int,h4:int,h5:int,h6:int,total:int,skips:int,texts:list<string>} */
    private function headings(string $html): array
    {
        $result = ['h1' => 0, 'h2' => 0, 'h3' => 0, 'h4' => 0, 'h5' => 0, 'h6' => 0, 'total' => 0, 'skips' => 0, 'texts' => []];
        preg_match_all('/<h([1-6])[^>]*>(.*?)<\/h\1>/isu', $html, $matches, PREG_SET_ORDER);
        $previous = 1;
        foreach ($matches as $match) {
            $level = (int) $match[1];
            $result['h'.$level]++;
            $result['total']++;
            $result['texts'][] = trim(strip_tags($match[2]));
            if ($level > $previous + 1) $result['skips']++;
            $previous = $level;
        }
        return $result;
    }

    /** @return array{total:int,with_alt:int,with_dimensions:int} */
    private function images(string $html): array
    {
        preg_match_all('/<img\b[^>]*>/iu', $html, $matches);
        $total = count($matches[0] ?? []);
        $withAlt = 0;
        $withDimensions = 0;
        foreach ($matches[0] ?? [] as $tag) {
            if (preg_match('/\balt=["\'][^"\']+["\']/iu', $tag)) $withAlt++;
            if (preg_match('/\bwidth=["\']?\d+/iu', $tag) && preg_match('/\bheight=["\']?\d+/iu', $tag)) $withDimensions++;
        }
        return ['total' => $total, 'with_alt' => $withAlt, 'with_dimensions' => $withDimensions];
    }

    /** @return array{internal:int,external:int,unsafe_blank:int} */
    private function links(string $html): array
    {
        preg_match_all('/<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>/iu', $html, $matches, PREG_SET_ORDER);
        $result = ['internal' => 0, 'external' => 0, 'unsafe_blank' => 0];
        foreach ($matches as $match) {
            $url = $match[1];
            if (str_starts_with($url, '/') || str_starts_with($url, '#')) $result['internal']++;
            elseif (preg_match('/^https?:\/\//i', $url)) $result['external']++;
            if (preg_match('/target=["\']_blank["\']/i', $match[0]) && ! preg_match('/rel=["\'][^"\']*noopener/i', $match[0])) $result['unsafe_blank']++;
        }
        return $result;
    }

    /** @param list<array<string,mixed>> $checks */
    private function rangeCheck(array &$checks, string $code, int $value, int $min, int $max, int $weight, string $success, string $failure, string $group): void
    {
        $this->check($checks, $code, $value >= $min && $value <= $max, $weight, $success, $failure, $group, ['value' => $value, 'min' => $min, 'max' => $max]);
    }

    /** @param list<array<string,mixed>> $checks @param list<string> $excludedGroups */
    private function score(array $checks, array $excludedGroups = []): int
    {
        $filtered = array_filter($checks, fn ($check) => ! in_array($check['group'], $excludedGroups, true));
        $available = array_sum(array_column($filtered, 'weight'));
        $earned = array_sum(array_map(fn ($check) => $check['passed'] ? $check['weight'] : 0, $filtered));
        return (int) round(($earned / max(1, $available)) * 100);
    }

    private function grade(int $score): string
    {
        return $score >= 85 ? 'excellent' : ($score >= 70 ? 'good' : ($score >= 50 ? 'needs_improvement' : 'poor'));
    }

    /** @param list<array<string,mixed>> $checks @param array<string,mixed> $context */
    private function check(array &$checks, string $code, bool $passed, int $weight, string $success, string $failure, string $group, array $context = []): void
    {
        $checks[] = [
            'code' => $code,
            'passed' => $passed,
            'status' => $passed ? 'good' : ($weight >= 7 ? 'problem' : 'improvement'),
            'weight' => $weight,
            'group' => $group,
            'message' => $passed ? $success : $failure,
            'context' => $context,
        ];
    }

    private function plainText(string $html): string
    {
        return trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
    }

    /** @return list<string> */
    private function words(string $text): array
    {
        return preg_split('/[\s\x{200c}]+/u', trim($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    }
}
