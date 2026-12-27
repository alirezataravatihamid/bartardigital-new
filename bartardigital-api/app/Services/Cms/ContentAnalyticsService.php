<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsContent;
use App\Models\CmsContentView;
use Illuminate\Http\Request;

final class ContentAnalyticsService
{
    public function recordView(CmsContent $content, Request $request): bool
    {
        $signature = implode('|', [(string) $request->ip(), (string) $request->userAgent(), (string) config('app.key')]);
        $hash = hash('sha256', $signature);
        $exists = CmsContentView::query()->where('content_id', $content->id)->where('visitor_hash', $hash)->where('viewed_at', '>=', now()->subMinutes(30))->exists();
        if ($exists) return false;

        CmsContentView::query()->create([
            'content_id' => $content->id,
            'user_id' => $request->user()?->id,
            'visitor_hash' => $hash,
            'referrer' => mb_substr((string) $request->headers->get('referer'), 0, 255),
            'utm_source' => mb_substr((string) $request->query('utm_source'), 0, 255),
            'utm_medium' => mb_substr((string) $request->query('utm_medium'), 0, 255),
            'utm_campaign' => mb_substr((string) $request->query('utm_campaign'), 0, 255),
            'viewed_at' => now(),
        ]);

        return true;
    }
}
