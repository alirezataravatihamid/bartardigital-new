<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\User;
use App\Models\Order;
use App\Models\CmsComment;
use App\Models\CmsNewsletterSubscriber;
use App\Services\Marketing\BrevoService;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SellerOffer;
use App\Models\Inventory;
use App\Models\Brand;
use App\Models\ProductCategory;
use App\Models\Warranty;
use App\Models\ProductReview;
use App\Services\Catalog\CatalogCache;
use App\Services\Notification\ActivityNotificationRegistrar;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

final class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
    }

    public function boot(): void
    {
        $consoleCommand = app()->runningInConsole() ? (string) ($_SERVER['argv'][1] ?? '') : '';
        $skipActivityNotifications = in_array($consoleCommand, [
            'package:discover', 'migrate', 'migrate:fresh', 'migrate:refresh', 'migrate:reset',
            'db:seed', 'test', 'config:cache', 'route:cache', 'view:cache', 'optimize', 'optimize:clear',
        ], true);
        if (! $skipActivityNotifications) {
            app(ActivityNotificationRegistrar::class)->register();
        }
        RateLimiter::for(
            'login',
            fn (Request $request): Limit => Limit::perMinute(5)->by(
                mb_strtolower((string) ($request->input('identifier') ?? $request->input('email'))).'|'.$request->ip(),
            ),
        );

        RateLimiter::for(
            'comments',
            fn (Request $request): Limit => Limit::perMinute(4)->by(
                (string) ($request->user()?->getAuthIdentifier() ?? $request->ip()),
            ),
        );


        $capture = function (?string $email, ?string $name, string $source): void {
            app(BrevoService::class)->upsert($email, $name, $source);
        };
        User::saved(fn (User $user) => $capture($user->email, $user->name, 'user'));
        Order::created(fn (Order $order) => $capture($order->email, $order->customer_name, 'order'));
        CmsComment::created(fn (CmsComment $comment) => $capture($comment->author_email, $comment->author_name, 'comment'));
        CmsNewsletterSubscriber::saved(fn (CmsNewsletterSubscriber $subscriber) => $capture($subscriber->email, $subscriber->name, 'newsletter'));

        $invalidateCatalog = fn ($model = null): mixed => app(CatalogCache::class)->bump();
        foreach ([Product::class, ProductVariant::class, SellerOffer::class, Inventory::class, Brand::class, ProductCategory::class, Warranty::class, ProductReview::class] as $modelClass) {
            $modelClass::saved($invalidateCatalog);
            $modelClass::deleted($invalidateCatalog);
        }

        Gate::before(function (User $user): ?bool {
            return $user->roles()->where('slug', 'super-admin')->exists()
                ? true
                : null;
        });
    }
}
