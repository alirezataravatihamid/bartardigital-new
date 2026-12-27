<?php

declare(strict_types=1);

namespace App\Services\Ai;

use App\Services\SettingsService;
use Illuminate\Support\Facades\Http;
use Throwable;

final readonly class ContentReviewService
{
    public function __construct(private SettingsService $settings) {}

    /** @param array<string,mixed> $payload @return array<string,mixed> */
    public function review(array $payload): array
    {
        $config = $this->settings->group('ai');
        $enabled = filter_var($config['ai.enabled'] ?? false, FILTER_VALIDATE_BOOL);
        if (! $enabled) {
            return $this->fallback($payload, 'AI غیرفعال است. از تنظیمات هوش مصنوعی، Ollama را فعال کنید.');
        }

        $provider = (string) ($config['ai.provider'] ?? 'ollama');
        if ($provider !== 'ollama') {
            return $this->fallback($payload, 'در نسخه رایگان فعلی، ارائه‌دهنده پشتیبانی‌شده Ollama است.');
        }

        $url = rtrim((string) ($config['ai.ollama_url'] ?? 'http://127.0.0.1:11434'), '/');
        $model = (string) ($config['ai.model'] ?? 'qwen3:4b');
        $timeout = max(15, min(300, (int) ($config['ai.timeout'] ?? 90)));

        try {
            $response = Http::timeout($timeout)->post($url.'/api/chat', [
                'model' => $model,
                'stream' => false,
                'format' => 'json',
                'messages' => [
                    ['role' => 'system', 'content' => $this->systemPrompt()],
                    ['role' => 'user', 'content' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)],
                ],
                'options' => ['temperature' => 0.2],
            ])->throw();

            $raw = (string) data_get($response->json(), 'message.content', '{}');
            $data = json_decode($raw, true, flags: JSON_THROW_ON_ERROR);
            if (! is_array($data)) throw new \RuntimeException('Invalid AI response.');

            return [
                'provider' => 'ollama',
                'model' => $model,
                'available' => true,
                'analysis' => $data,
            ];
        } catch (Throwable $exception) {
            return $this->fallback($payload, 'اتصال به Ollama برقرار نشد: '.$exception->getMessage());
        }
    }

    private function systemPrompt(): string
    {
        return <<<'PROMPT'
تو ویراستار ارشد فارسی، متخصص محتوای فروشگاهی و SEO هستی. محتوای ورودی را دقیق، کاربردی و بدون کلی‌گویی بررسی کن. فقط JSON معتبر با این ساختار برگردان:
{
  "overall_score": 0,
  "summary": "",
  "strengths": [""],
  "critical_issues": [""],
  "seo_suggestions": [""],
  "readability_suggestions": [""],
  "conversion_suggestions": [""],
  "fact_risks": [""],
  "rewritten_title": "",
  "rewritten_meta_description": "",
  "suggested_outline": [""],
  "suggested_keywords": [""]
}
امتیاز بین صفر تا صد باشد. متن فارسی طبیعی باشد. اطلاعات و ادعاهای نامطمئن را به‌عنوان ریسک علامت بزن و جعل نکن.
PROMPT;
    }

    /** @param array<string,mixed> $payload @return array<string,mixed> */
    private function fallback(array $payload, string $message): array
    {
        $content = trim(strip_tags((string) ($payload['content'] ?? '')));
        $words = preg_split('/[\s\x{200c}]+/u', $content, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return [
            'provider' => 'heuristic',
            'model' => null,
            'available' => false,
            'message' => $message,
            'analysis' => [
                'overall_score' => min(100, max(20, count($words) >= 600 ? 75 : 45)),
                'summary' => count($words) >= 600 ? 'طول محتوا مناسب است؛ برای پیشنهادهای عمیق‌تر AI محلی را فعال کنید.' : 'محتوا کوتاه است و برای پوشش بهتر موضوع نیاز به جزئیات بیشتری دارد.',
                'strengths' => [],
                'critical_issues' => count($words) < 300 ? ['محتوا کمتر از ۳۰۰ واژه است.'] : [],
                'seo_suggestions' => ['عبارت کلیدی را در عنوان، مقدمه و یک زیرعنوان به‌صورت طبیعی استفاده کنید.'],
                'readability_suggestions' => ['پاراگراف‌ها را کوتاه و هر بخش را با زیرعنوان مشخص کنید.'],
                'conversion_suggestions' => ['مزیت، ضمانت، شرایط خرید و دعوت به اقدام روشن اضافه کنید.'],
                'fact_risks' => [],
                'rewritten_title' => (string) ($payload['title'] ?? ''),
                'rewritten_meta_description' => '',
                'suggested_outline' => [],
                'suggested_keywords' => [],
            ],
        ];
    }
}
