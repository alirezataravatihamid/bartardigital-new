<?php

declare(strict_types=1);

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        foreach ([
            ['theme.primary', '#f58220'],
            ['theme.primary_strong', '#d96808'],
            ['theme.ink', '#29292c'],
            ['theme.surface', '#fff8f1'],
            ['theme.radius', 18],
        ] as [$key, $value]) {
            Setting::query()->updateOrCreate(
                ['key' => $key],
                [
                    'group' => 'theme',
                    'value' => $value,
                    'is_public' => true,
                ],
            );
        }
    }

    public function down(): void
    {
        Setting::query()->whereIn('key', [
            'theme.primary',
            'theme.primary_strong',
            'theme.ink',
            'theme.surface',
            'theme.radius',
        ])->delete();
    }
};
