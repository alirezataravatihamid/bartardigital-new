<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

final class User extends Authenticatable
{
    use HasApiTokens;
    use HasFactory;
    use HasUlids;
    use Notifiable;
    use SoftDeletes;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'email',
        'mobile',
        'avatar_path',
        'editorial_title',
        'editorial_bio',
        'password',
        'is_active',
        'email_verified_at',
    ];

    /** @var list<string> */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)
            ->withPivot('expires_at')
            ->withTimestamps();
    }

    public function directPermissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'permission_user')
            ->withPivot('expires_at')
            ->withTimestamps();
    }

    public function deniedPermissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'user_permission_denials')
            ->withPivot('expires_at')
            ->withTimestamps();
    }

    public function sellers(): BelongsToMany
    {
        return $this->belongsToMany(Seller::class)
            ->withPivot(['title', 'is_owner'])
            ->withTimestamps();
    }

    public function customerGroups(): BelongsToMany
    {
        return $this->belongsToMany(CustomerGroup::class)->withTimestamps();
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function wallet(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(WalletAccount::class);
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function wishlistProducts(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'wishlists')->withTimestamps();
    }

    public function hasPermission(string $permission): bool
    {
        $now = now();

        $isDenied = $this->deniedPermissions()
            ->where('slug', $permission)
            ->where(function ($query) use ($now): void {
                $query
                    ->whereNull('user_permission_denials.expires_at')
                    ->orWhere('user_permission_denials.expires_at', '>', $now);
            })
            ->exists();

        if ($isDenied) {
            return false;
        }

        $hasDirectPermission = $this->directPermissions()
            ->where('slug', $permission)
            ->where(function ($query) use ($now): void {
                $query
                    ->whereNull('permission_user.expires_at')
                    ->orWhere('permission_user.expires_at', '>', $now);
            })
            ->exists();

        if ($hasDirectPermission) {
            return true;
        }

        return $this->roles()
            ->where(function ($query) use ($now): void {
                $query
                    ->whereNull('role_user.expires_at')
                    ->orWhere('role_user.expires_at', '>', $now);
            })
            ->whereHas(
                'permissions',
                fn ($permissionQuery) => $permissionQuery->where('slug', $permission),
            )
            ->exists();
    }
}
