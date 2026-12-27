<?php

declare(strict_types=1);

namespace App\Services\Seo;

use App\Models\SeoRedirect;
use App\Models\User;

final class RedirectService
{
    public function create(User $user, array $data): SeoRedirect
    {
        return SeoRedirect::query()->create([...$data, 'created_by' => $user->id]);
    }

    public function update(SeoRedirect $redirect, array $data): SeoRedirect
    {
        $redirect->update($data);
        return $redirect->fresh();
    }

    public function delete(SeoRedirect $redirect): void
    {
        $redirect->delete();
    }
}
