<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Str;

final class SlugService
{
    public function normalize(string $value): string
    {
        $value = str_replace(['ي', 'ك'],['ی', 'ک'], mb_strtolower(trim($value)));
        $value = (string) preg_replace('/[^\p{L}\p{N}]+/u', '-', $value);
        $value = trim($value, '-');
        return $value !== '' ? $value: Str::lower(Str::random(12));
    }
}
