<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\CmsContent;
use App\Models\CmsMedia;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

final class EditorialMediaSeeder extends Seeder
{
    public function run(): void
    {
        $author = User::query()->orderBy('created_at')->first();
        $disk = Storage::disk('public');
        $assets = [
            'technology-news' => ['editorial/technology-news.jpg', 'اخبار فناوری برتر دیجیتال'],
            'expert-review' => ['editorial/expert-review.jpg', 'بررسی تخصصی برتر دیجیتال'],
            'buying-guide' => ['editorial/buying-guide.jpg', 'راهنمای خرید برتر دیجیتال'],
            'tutorial' => ['editorial/tutorial.jpg', 'آموزش برتر دیجیتال'],
            'general' => ['editorial/general.jpg', 'مجله برتر دیجیتال'],
        ];

        $media = [];
        foreach ($assets as $key => [$path, $title]) {
            if (! $disk->exists($path)) continue;
            $absolute = $disk->path($path);
            $dimensions = @getimagesize($absolute) ?: [null, null];
            $item = CmsMedia::withTrashed()->firstOrCreate(
                ['disk' => 'public', 'path' => $path],
                [
                    'uploaded_by' => $author?->id,
                    'file_name' => basename($path),
                    'mime_type' => 'image/jpeg',
                    'size' => max(1, (int) @filesize($absolute)),
                    'width' => $dimensions[0] ?? null,
                    'height' => $dimensions[1] ?? null,
                    'title' => $title,
                    'alt_text' => $title,
                ],
            );
            if ($item->trashed()) $item->restore();
            $media[$key] = $item;
        }

        CmsContent::query()
            ->whereNull('featured_media_id')
            ->whereHas('type', fn ($query) => $query->whereIn('key', ['post', 'buying-guide', 'review', 'news']))
            ->with(['type', 'terms.taxonomy', 'terms.term'])
            ->chunkById(100, function ($contents) use ($media): void {
                foreach ($contents as $content) {
                    $category = $content->terms->first(fn ($row) => $row->taxonomy?->key === 'category')?->term?->slug;
                    $key = match (true) {
                        $category === 'technology-news', $content->type?->key === 'news' => 'technology-news',
                        $category === 'expert-review', $content->type?->key === 'review' => 'expert-review',
                        $category === 'buying-guide', $content->type?->key === 'buying-guide' => 'buying-guide',
                        $category === 'tutorial' => 'tutorial',
                        default => 'general',
                    };
                    if (isset($media[$key])) $content->update(['featured_media_id' => $media[$key]->id]);
                }
            });
    }
}
