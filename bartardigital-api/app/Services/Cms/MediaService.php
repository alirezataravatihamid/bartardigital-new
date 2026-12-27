<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\CmsMedia;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final class MediaService
{
    /**
     * @param array<string, mixed> $data
     */
    public function upload(
        UploadedFile $file,
        User $user,
        array $data,
    ): CmsMedia {
        $disk = 'public';
        $path = $file->store(
            'media/'.now()->format('Y/m'),
            $disk,
        );

        if (! is_string($path)) {
            throw new RuntimeException('Unable to store the uploaded media file.');
        }

        [$width, $height] = $this->imageDimensions($file);

        return CmsMedia::query()->create([
            'folder_id' => $data['folder_id'] ?? null,
            'uploaded_by' => $user->id,
            'disk' => $disk,
            'path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size' => $file->getSize(),
            'width' => $width,
            'height' => $height,
            'title' => $data['title']
                ?? pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
            'alt_text' => $data['alt_text'] ?? null,
            'caption' => $data['caption'] ?? null,
        ]);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(CmsMedia $media, array $data): CmsMedia
    {
        $media->update($data);

        return $media->fresh();
    }

    public function delete(CmsMedia $media): void
    {
        Storage::disk($media->disk)->delete($media->path);
        $media->delete();
    }

    /**
     * @return array{int|null, int|null}
     */
    private function imageDimensions(UploadedFile $file): array
    {
        $mimeType = (string) $file->getMimeType();

        if (! str_starts_with($mimeType, 'image/')) {
            return [null, null];
        }

        $dimensions = @getimagesize($file->getRealPath());

        if ($dimensions === false) {
            return [null, null];
        }

        return [$dimensions[0], $dimensions[1]];
    }
}
