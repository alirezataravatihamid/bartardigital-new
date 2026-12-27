<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\AppVersionController;
use App\Http\Controllers\Api\V1\Admin\AiContentController;
use App\Http\Controllers\Api\V1\Admin\AutosaveController;
use App\Http\Controllers\Api\V1\Admin\CommentModerationController;
use App\Http\Controllers\Api\V1\Admin\ContentController;
use App\Http\Controllers\Api\V1\Admin\EditorialAuthorController;
use App\Http\Controllers\Api\V1\Admin\ContentTypeController;
use App\Http\Controllers\Api\V1\Admin\CustomFieldController;
use App\Http\Controllers\Api\V1\Admin\MenuController as AdminMenuController;
use App\Http\Controllers\Api\V1\Admin\NewsletterController as AdminNewsletterController;
use App\Http\Controllers\Api\V1\Admin\TemplateController;
use App\Http\Controllers\Api\V1\Admin\WorkflowController;
use App\Http\Controllers\Api\V1\Admin\MediaController;
use App\Http\Controllers\Api\V1\Admin\NotificationCampaignController;
use App\Http\Controllers\Api\V1\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\V1\Admin\RedirectController;
use App\Http\Controllers\Api\V1\Admin\RevisionController;
use App\Http\Controllers\Api\V1\Admin\RoleController;
use App\Http\Controllers\Api\V1\Admin\SeoAnalysisController;
use App\Http\Controllers\Api\V1\Admin\TaxonomyController as AdminTaxonomyController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\Admin\CatalogController as AdminCatalogController;
use App\Http\Controllers\Api\V1\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\V1\Admin\CustomerController as AdminCustomerController;
use App\Http\Controllers\Api\V1\Admin\CustomerGroupController as AdminCustomerGroupController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\V1\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Api\V1\Admin\SellerController as AdminSellerController;
use App\Http\Controllers\Api\V1\Admin\SellerSettlementController as AdminSellerSettlementController;
use App\Http\Controllers\Api\V1\Admin\SellerProductRequestController as AdminSellerProductRequestController;
use App\Http\Controllers\Api\V1\Admin\ShippingMethodController as AdminShippingMethodController;
use App\Http\Controllers\Api\V1\Public\CatalogExperienceController;
use App\Http\Controllers\Api\V1\Public\PriceAlertController;
use App\Http\Controllers\Api\V1\Public\ProductQuestionController;
use App\Http\Controllers\Api\V1\Admin\ProductQuestionController as AdminProductQuestionController;
use App\Http\Controllers\Api\V1\Public\CartController;
use App\Http\Controllers\Api\V1\Public\CatalogController as PublicCatalogController;
use App\Http\Controllers\Api\V1\Public\CheckoutController;
use App\Http\Controllers\Api\V1\Public\ReviewController as PublicReviewController;
use App\Http\Controllers\Api\V1\Public\SellerReviewController;
use App\Http\Controllers\Api\V1\DeviceTokenController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\HeartbeatController;
use App\Http\Controllers\Api\V1\MetaController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\NotificationPreferenceController;
use App\Http\Controllers\Api\V1\Public\BlogController;
use App\Http\Controllers\Api\V1\Public\CommentController;
use App\Http\Controllers\Api\V1\Public\FeedController;
use App\Http\Controllers\Api\V1\Public\ExpressDeliveryController;
use App\Http\Controllers\Api\V1\Public\MenuController;
use App\Http\Controllers\Api\V1\Public\NewsletterController;
use App\Http\Controllers\Api\V1\Public\PageController;
use App\Http\Controllers\Api\V1\Public\ProductController;
use App\Http\Controllers\Api\V1\Public\PromotionController;
use App\Http\Controllers\Api\V1\Public\SitemapController;
use App\Http\Controllers\Api\V1\Public\TaxonomyController;
use App\Http\Controllers\Api\V1\Public\StoreExperienceController;
use App\Http\Controllers\Api\V1\SettingsController;
use App\Http\Controllers\Api\V1\Seller\SellerPortalController;
use App\Http\Controllers\Api\V1\Admin\WarrantyController as AdminWarrantyController;
use App\Http\Controllers\Api\V1\Admin\WalletController as AdminWalletController;
use App\Http\Controllers\Api\V1\Admin\AdvancedBulkController;
use App\Http\Controllers\Api\V1\Admin\AutoPricingController;
use App\Http\Controllers\Api\V1\Admin\BackupController;
use App\Http\Controllers\Api\V1\Admin\MarketingController;
use App\Http\Controllers\Api\V1\Admin\OperationsController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use App\Http\Controllers\Api\V1\Admin\AccountingController;
use App\Http\Controllers\Api\V1\Admin\SystemHealthController;
use App\Http\Controllers\Api\V1\Admin\ShippingZoneController as AdminShippingZoneController;
use App\Http\Controllers\Api\V1\Admin\DeliverySlotController as AdminDeliverySlotController;
use App\Http\Controllers\Api\V1\Public\WalletController as PublicWalletController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')
    ->name('api.v1.')
    ->group(function (): void {
        Route::get('health', HealthController::class)->name('health');
        Route::get('heartbeat', HeartbeatController::class)->name('heartbeat');
        Route::get('meta/version', [MetaController::class, 'version']);
        Route::get('meta/apps/{app}/{platform}', [MetaController::class, 'app']);
        Route::get('settings/public', [SettingsController::class, 'public']);
        Route::get('delivery/express-3h', ExpressDeliveryController::class);
        Route::get('store/experience', StoreExperienceController::class);

        Route::post('auth/login', [AuthController::class, 'login'])
            ->middleware('throttle:login');
        Route::post('auth/otp/request', [AuthController::class, 'requestOtp'])
            ->middleware('throttle:login');
        Route::post('auth/otp/verify', [AuthController::class, 'verifyOtp'])
            ->middleware('throttle:login');

        Route::get('products', [ProductController::class, 'index'])
            ->name('products.index');
        Route::get('products/facets', [ProductController::class, 'facets'])
            ->name('products.facets');
        Route::get('products/{slug}', [ProductController::class, 'show'])
            ->name('products.show');
        Route::get('catalog/suggestions', [CatalogExperienceController::class, 'suggestions']);
        Route::get('catalog/compare', [CatalogExperienceController::class, 'compare']);
        Route::get('products/{product}/price-history', [CatalogExperienceController::class, 'priceHistory']);
        Route::get('products/{product}/promotions', [PromotionController::class, 'product']);
        Route::get('products/{product}/questions', [ProductQuestionController::class, 'index']);
        Route::post('products/{product}/questions', [ProductQuestionController::class, 'store'])->middleware('throttle:comments');
        Route::post('products/{product}/price-alerts', [PriceAlertController::class, 'store'])->middleware('throttle:comments');

        Route::get('catalog/categories', [PublicCatalogController::class, 'categories']);
        Route::get('catalog/categories/{slug}', [PublicCatalogController::class, 'category']);
        Route::get('catalog/brands', [PublicCatalogController::class, 'brands']);
        Route::get('catalog/brands/{slug}', [PublicCatalogController::class, 'brand']);
        Route::get('cart', [CartController::class, 'show']);
        Route::post('cart/items', [CartController::class, 'store']);
        Route::put('cart/items/{item}', [CartController::class, 'update']);
        Route::delete('cart/items/{item}', [CartController::class, 'destroy']);
        Route::get('checkout/options', [CheckoutController::class, 'options']);
        Route::post('checkout/promotion-preview', [CheckoutController::class, 'promotionPreview'])->middleware('throttle:60,1');
        Route::post('checkout', [CheckoutController::class, 'store'])->middleware('throttle:20,1');
        Route::get('reviews', [PublicReviewController::class, 'latest']);
        Route::get('products/{product}/reviews', [PublicReviewController::class, 'index']);
        Route::post('products/{product}/reviews', [PublicReviewController::class, 'store'])->middleware('throttle:comments');

        Route::prefix('blog')->group(function (): void {
            Route::get('posts', [BlogController::class, 'index']);
            Route::get('taxonomies/{taxonomy}', [TaxonomyController::class, 'show']);
            Route::get('feed.xml', FeedController::class);
            Route::get('{content}/comments', [CommentController::class, 'index']);
            Route::get('{slug}', [BlogController::class, 'show']);
            Route::post('{slug}/like', [BlogController::class, 'toggleLike'])->middleware('throttle:comments');
            Route::post('{content}/comments', [CommentController::class, 'store'])
                ->middleware('throttle:comments');
        });

        Route::get('pages/{slug}', [PageController::class, 'show']);
        Route::get('sitemap.xml', SitemapController::class);
        Route::get('menus/{location}', MenuController::class);
        Route::post('newsletter/subscribe', [NewsletterController::class, 'subscribe'])
            ->middleware('throttle:comments');
        Route::get('newsletter/confirm/{token}', [NewsletterController::class, 'confirm']);
        Route::post('newsletter/unsubscribe', [NewsletterController::class, 'unsubscribe'])
            ->middleware('throttle:comments');

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::get('auth/me', [AuthController::class, 'me']);
            Route::post('auth/logout', [AuthController::class, 'logout']);
            Route::put('auth/password', [AuthController::class, 'setPassword']);

            Route::put('account/profile', [AccountController::class, 'updateProfile']);
            Route::get('account/orders', [AccountController::class, 'orders']);
            Route::get('account/return-requests', [AccountController::class, 'returnRequests']);
            Route::post('account/order-items/{orderItem}/return-requests', [AccountController::class, 'storeReturnRequest']);
            Route::post('account/orders/{order}/seller-reviews', [SellerReviewController::class, 'store']);
            Route::get('account/addresses', [AccountController::class, 'addresses']);
            Route::post('account/addresses', [AccountController::class, 'storeAddress']);
            Route::delete('account/addresses/{address}', [AccountController::class, 'destroyAddress']);
            Route::get('account/wishlist', [AccountController::class, 'wishlist']);
            Route::post('account/wishlist/{product}', [AccountController::class, 'toggleWishlist']);
            Route::get('account/wallet', [PublicWalletController::class, 'show']);

            Route::prefix('notifications')->group(function (): void {
                Route::get('/', [NotificationController::class, 'index']);
                Route::get('unread-count', [NotificationController::class, 'unreadCount']);
                Route::patch('{notification}/read', [NotificationController::class, 'markRead']);
                Route::post('read-all', [NotificationController::class, 'markAllRead']);
                Route::delete('{notification}', [NotificationController::class, 'destroy']);
            });

            Route::prefix('seller')->middleware('permission:seller.panel.access')->group(function (): void {
                Route::get('dashboard', [SellerPortalController::class, 'dashboard']);
                Route::get('options', [SellerPortalController::class, 'options']);
                Route::get('catalog', [SellerPortalController::class, 'catalog']);
                Route::get('offers', [SellerPortalController::class, 'offers']);
                Route::post('offers', [SellerPortalController::class, 'storeOffer'])->middleware('permission:seller.offers.manage');
                Route::put('offers/{offer}', [SellerPortalController::class, 'updateOffer'])->middleware('permission:seller.offers.manage');
                Route::get('product-requests', [SellerPortalController::class, 'productRequests']);
                Route::post('product-requests', [SellerPortalController::class, 'storeProductRequest'])->middleware('permission:seller.offers.manage');
                Route::get('orders', [SellerPortalController::class, 'orders'])->middleware('permission:orders.seller.manage');
                Route::get('shipments', [SellerPortalController::class, 'shipments'])->middleware('permission:orders.seller.manage');
                Route::put('shipments/{order}', [SellerPortalController::class, 'updateShipment'])->middleware('permission:orders.seller.manage');
                Route::get('finance', [SellerPortalController::class, 'finance']);
                Route::get('warehouses', [SellerPortalController::class, 'warehouses']);
                Route::post('warehouses', [SellerPortalController::class, 'storeWarehouse'])->middleware('permission:seller.offers.manage');
                Route::put('warehouses/{warehouse}', [SellerPortalController::class, 'updateWarehouse'])->middleware('permission:seller.offers.manage');
                Route::delete('warehouses/{warehouse}', [SellerPortalController::class, 'destroyWarehouse'])->middleware('permission:seller.offers.manage');
                Route::get('inventories', [SellerPortalController::class, 'inventories']);
                Route::post('inventories/adjust', [SellerPortalController::class, 'adjustInventory'])->middleware('permission:seller.offers.manage');
                Route::get('returns', [SellerPortalController::class, 'returns'])->middleware('permission:orders.seller.manage');
                Route::put('returns/{sellerReturnRequest}', [SellerPortalController::class, 'updateReturn'])->middleware('permission:orders.seller.manage');
                Route::get('media', [MediaController::class, 'index']);
                Route::post('media', [MediaController::class, 'store'])->middleware('permission:seller.offers.manage');
                Route::put('media/{media}', [MediaController::class, 'update'])->middleware('permission:seller.offers.manage');
                Route::delete('media/{media}', [MediaController::class, 'destroy'])->middleware('permission:seller.offers.manage');
            });

            Route::post('devices', [DeviceTokenController::class, 'store']);
            Route::delete('devices/{tokenHash}', [DeviceTokenController::class, 'destroy']);
            Route::get('notification-preferences', [NotificationPreferenceController::class, 'index']);
            Route::put('notification-preferences', [NotificationPreferenceController::class, 'update']);

            Route::prefix('admin')->group(function (): void {

                Route::get('dashboard', AdminDashboardController::class)
                    ->middleware('permission:catalog.view');

                Route::get('catalog/categories', [AdminCatalogController::class, 'categories'])->middleware('permission:catalog.view');
                Route::get('catalog/categories/{category}', [AdminCatalogController::class, 'category'])->middleware('permission:catalog.view');
                Route::post('catalog/categories', [AdminCatalogController::class, 'storeCategory'])->middleware('permission:catalog.manage');
                Route::put('catalog/categories/{category}', [AdminCatalogController::class, 'updateCategory'])->middleware('permission:catalog.manage');
                Route::delete('catalog/categories/{category}', [AdminCatalogController::class, 'destroyCategory'])->middleware('permission:catalog.manage');
                Route::get('catalog/brands', [AdminCatalogController::class, 'brands'])->middleware('permission:catalog.view');
                Route::get('catalog/brands/{brand}', [AdminCatalogController::class, 'brand'])->middleware('permission:catalog.view');
                Route::post('catalog/brands', [AdminCatalogController::class, 'storeBrand'])->middleware('permission:catalog.manage');
                Route::put('catalog/brands/{brand}', [AdminCatalogController::class, 'updateBrand'])->middleware('permission:catalog.manage');
                Route::delete('catalog/brands/{brand}', [AdminCatalogController::class, 'destroyBrand'])->middleware('permission:catalog.manage');

                Route::get('customers', [AdminCustomerController::class, 'index'])->middleware('permission:customers.manage');
                Route::get('customers/{customer}', [AdminCustomerController::class, 'show'])->middleware('permission:customers.manage');
                Route::put('customers/{customer}', [AdminCustomerController::class, 'update'])->middleware('permission:customers.manage');
                Route::get('customers/{customer}/wallet', [AdminWalletController::class, 'show'])->middleware('permission:customers.manage');
                Route::post('customers/{customer}/wallet/transactions', [AdminWalletController::class, 'transact'])->middleware('permission:customers.manage');
                Route::put('customers/{customer}/wallet/status', [AdminWalletController::class, 'updateStatus'])->middleware('permission:customers.manage');

                Route::get('orders', [AdminOrderController::class, 'index'])->middleware('permission:orders.manage');
                Route::get('orders/{order}', [AdminOrderController::class, 'show'])->middleware('permission:orders.manage');
                Route::put('orders/{order}', [AdminOrderController::class, 'update'])->middleware('permission:orders.manage');

                Route::apiResource('sellers', AdminSellerController::class)->except(['show'])->middleware('permission:seller.manage');
                Route::get('seller-settlements', [AdminSellerSettlementController::class, 'index'])->middleware('permission:seller.manage');
                Route::get('seller-settlements/preview/{seller}', [AdminSellerSettlementController::class, 'preview'])->middleware('permission:seller.manage');
                Route::post('seller-settlements', [AdminSellerSettlementController::class, 'store'])->middleware('permission:seller.manage');
                Route::put('seller-settlements/{sellerSettlement}', [AdminSellerSettlementController::class, 'update'])->middleware('permission:seller.manage');
                Route::get('seller-product-requests', [AdminSellerProductRequestController::class, 'index'])->middleware('permission:seller.manage');
                Route::patch('seller-product-requests/{sellerProductRequest}/review', [AdminSellerProductRequestController::class, 'review'])->middleware('permission:seller.manage');
                Route::apiResource('coupons', AdminCouponController::class)->except(['show'])->middleware('permission:marketing.manage');
                Route::apiResource('customer-groups', AdminCustomerGroupController::class)->except(['show'])->middleware('permission:marketing.manage');
                Route::apiResource('shipping-methods', AdminShippingMethodController::class)->except(['show'])->middleware('permission:shipping.manage');
                Route::apiResource('shipping-zones', AdminShippingZoneController::class)->except(['show'])->middleware('permission:shipping.manage');
                Route::apiResource('delivery-slots', AdminDeliverySlotController::class)->except(['show'])->middleware('permission:shipping.manage');
                Route::apiResource('warranties', AdminWarrantyController::class)->except(['show'])->middleware('permission:catalog.manage');
                Route::get('product-reviews', [AdminReviewController::class, 'index'])->middleware('permission:catalog.reviews.manage');
                Route::put('product-reviews/{review}', [AdminReviewController::class, 'update'])->middleware('permission:catalog.reviews.manage');
                Route::delete('product-reviews/{review}', [AdminReviewController::class, 'destroy'])->middleware('permission:catalog.reviews.manage');
                Route::get('catalog/options', [AdminProductController::class, 'options'])
                    ->middleware('permission:catalog.view');
                Route::get('editorial/authors', [EditorialAuthorController::class, 'index'])->middleware('permission:cms.content.manage');
                Route::put('editorial/authors/{user}', [EditorialAuthorController::class, 'update'])->middleware('permission:cms.content.manage');

                Route::get('products', [AdminProductController::class, 'index'])
                    ->middleware('permission:catalog.view');
                Route::post('products', [AdminProductController::class, 'store'])
                    ->middleware('permission:catalog.manage');
                Route::put('products/{product}', [AdminProductController::class, 'update'])
                    ->middleware('permission:catalog.manage');
                Route::delete('products/{product}', [AdminProductController::class, 'destroy'])
                    ->middleware('permission:catalog.manage');
                Route::get('products/export', [AdminProductController::class, 'export'])
                    ->middleware('permission:catalog.view');
                Route::post('products/bulk-update', [AdminProductController::class, 'bulkUpdate'])
                    ->middleware('permission:catalog.manage');
                Route::post('products/advanced-bulk/preview', [AdvancedBulkController::class, 'preview'])->middleware('permission:catalog.manage');
                Route::get('products/advanced-bulk/history', [AdvancedBulkController::class, 'history'])->middleware('permission:catalog.manage');
                Route::post('products/advanced-bulk/{batch}/undo', [AdvancedBulkController::class, 'undo'])->middleware('permission:catalog.manage');
                Route::post('products/advanced-bulk', AdvancedBulkController::class)
                    ->middleware('permission:catalog.manage');
                Route::post('products/dalga-preview', [AdminProductController::class, 'dalgaPreview'])
                    ->middleware('permission:catalog.manage');
                Route::post('products/{product}/restore', [AdminProductController::class, 'restore'])
                    ->middleware('permission:catalog.manage');
                Route::delete('products/{product}/force', [AdminProductController::class, 'forceDestroy'])
                    ->middleware('permission:catalog.manage');

                Route::get('reports/business-intelligence', [ReportController::class, 'dashboard'])
                    ->middleware('permission:orders.manage');
                Route::get('accounting/accounts', [AccountingController::class, 'accounts'])->middleware('permission:orders.manage');
                Route::get('accounting/journals', [AccountingController::class, 'journals'])->middleware('permission:orders.manage');
                Route::get('accounting/summary', [AccountingController::class, 'summary'])->middleware('permission:orders.manage');
                Route::post('accounting/journals', [AccountingController::class, 'store'])->middleware('permission:orders.manage');
                Route::post('accounting/sync', [AccountingController::class, 'sync'])->middleware('permission:orders.manage');

                Route::get('system/health', SystemHealthController::class)
                    ->middleware('permission:settings.manage');

                Route::get('operations/sellers', [OperationsController::class, 'sellers'])->middleware('permission:seller.manage');
                Route::get('operations/warehouses', [OperationsController::class, 'warehouses'])->middleware('permission:inventory.manage');
                Route::post('operations/warehouses', [OperationsController::class, 'storeWarehouse'])->middleware('permission:inventory.manage');
                Route::put('operations/warehouses/{warehouse}', [OperationsController::class, 'updateWarehouse'])->middleware('permission:inventory.manage');
                Route::delete('operations/warehouses/{warehouse}', [OperationsController::class, 'destroyWarehouse'])->middleware('permission:inventory.manage');
                Route::get('operations/inventories', [OperationsController::class, 'inventories'])->middleware('permission:inventory.manage');
                Route::put('operations/inventories/{inventory}', [OperationsController::class, 'adjustInventory'])->middleware('permission:inventory.manage');
                Route::get('operations/inventory-movements', [OperationsController::class, 'movements'])->middleware('permission:inventory.manage');

                Route::get('backups', [BackupController::class, 'index'])->middleware('permission:settings.manage');
                Route::post('backups', [BackupController::class, 'store'])->middleware('permission:settings.manage');
                Route::get('backups/{databaseBackup}/download', [BackupController::class, 'download'])->middleware('permission:settings.manage');
                Route::delete('backups/{databaseBackup}', [BackupController::class, 'destroy'])->middleware('permission:settings.manage');

                Route::get('auto-pricing/rules', [AutoPricingController::class, 'index'])->middleware('permission:catalog.view');
                Route::post('auto-pricing/rules', [AutoPricingController::class, 'store'])->middleware('permission:catalog.manage');
                Route::put('auto-pricing/rules/{autoPricingRule}', [AutoPricingController::class, 'update'])->middleware('permission:catalog.manage');
                Route::delete('auto-pricing/rules/{autoPricingRule}', [AutoPricingController::class, 'destroy'])->middleware('permission:catalog.manage');
                Route::post('auto-pricing/rules/{autoPricingRule}/run', [AutoPricingController::class, 'run'])->middleware('permission:catalog.manage');
                Route::post('auto-pricing/status', [AutoPricingController::class, 'status'])->middleware('permission:catalog.view');

                Route::get('marketing/contacts', [MarketingController::class, 'contacts'])->middleware('permission:marketing.manage');
                Route::post('marketing/brevo/sync', [MarketingController::class, 'sync'])->middleware('permission:marketing.manage');
                Route::get('products/{product}', [AdminProductController::class, 'show'])
                    ->middleware('permission:catalog.view');
                Route::get('product-questions', [AdminProductQuestionController::class, 'index'])
                    ->middleware('permission:catalog.view');
                Route::patch('product-questions/{question}', [AdminProductQuestionController::class, 'update'])
                    ->middleware('permission:catalog.manage');
                Route::post('product-questions/{question}/answers', [AdminProductQuestionController::class, 'answer'])
                    ->middleware('permission:catalog.manage');

                Route::apiResource('contents', ContentController::class)
                    ->middleware('permission:cms.content.manage');
                Route::post('contents/{content}/restore', [ContentController::class, 'restore'])
                    ->middleware('permission:cms.content.manage');
                Route::delete('contents/{content}/force', [ContentController::class, 'forceDestroy'])
                    ->middleware('permission:cms.content.manage');

                Route::apiResource('content-types', ContentTypeController::class)
                    ->except(['show'])
                    ->middleware('permission:cms.types.manage');

                Route::prefix('custom-fields')
                    ->middleware('permission:cms.custom_fields.manage')
                    ->group(function (): void {
                        Route::get('/', [CustomFieldController::class, 'index']);
                        Route::post('groups', [CustomFieldController::class, 'storeGroup']);
                        Route::put('groups/{fieldGroup}', [CustomFieldController::class, 'updateGroup']);
                        Route::delete('groups/{fieldGroup}', [CustomFieldController::class, 'destroyGroup']);
                        Route::post('groups/{fieldGroup}/fields', [CustomFieldController::class, 'storeField']);
                        Route::put('fields/{field}', [CustomFieldController::class, 'updateField']);
                        Route::delete('fields/{field}', [CustomFieldController::class, 'destroyField']);
                    });

                Route::prefix('workflows')
                    ->middleware('permission:cms.workflows.manage')
                    ->group(function (): void {
                        Route::get('/', [WorkflowController::class, 'index']);
                        Route::post('/', [WorkflowController::class, 'store']);
                        Route::post('{workflow}/states', [WorkflowController::class, 'storeState']);
                        Route::post('{workflow}/transitions', [WorkflowController::class, 'storeTransition']);
                    });
                Route::post(
                    'contents/{content}/transitions/{transition}',
                    [WorkflowController::class, 'transitionContent'],
                )->middleware('permission:cms.content.manage');

                Route::apiResource('menus', AdminMenuController::class)
                    ->except(['show'])
                    ->middleware('permission:cms.menus.manage');
                Route::post('menus/{menu}/items', [AdminMenuController::class, 'storeItem'])
                    ->middleware('permission:cms.menus.manage');
                Route::put('menu-items/{menuItem}', [AdminMenuController::class, 'updateItem'])
                    ->middleware('permission:cms.menus.manage');
                Route::delete('menu-items/{menuItem}', [AdminMenuController::class, 'destroyItem'])
                    ->middleware('permission:cms.menus.manage');

                Route::apiResource('templates', TemplateController::class)
                    ->except(['show'])
                    ->middleware('permission:cms.templates.manage');

                Route::get('newsletter/subscribers', [AdminNewsletterController::class, 'index'])
                    ->middleware('permission:cms.newsletter.manage');

                Route::get('contents/{content}/revisions', [RevisionController::class, 'index'])
                    ->middleware('permission:cms.content.view_revisions');
                Route::post(
                    'contents/{content}/revisions/{revision}/restore',
                    [RevisionController::class, 'restore'],
                )->middleware('permission:cms.content.restore_revision');

                Route::get('contents/{content}/autosave', [AutosaveController::class, 'show'])
                    ->middleware('permission:cms.content.manage');
                Route::put('contents/{content}/autosave', [AutosaveController::class, 'store'])
                    ->middleware('permission:cms.content.manage');

                Route::post('seo/analyze', SeoAnalysisController::class)
                    ->middleware('permission:seo.analyze');
                Route::post('ai/content-review', AiContentController::class)
                    ->middleware('permission:seo.analyze');

                Route::get('comments', [CommentModerationController::class, 'index'])
                    ->middleware('permission:cms.comments.moderate');
                Route::patch('comments/{comment}', [CommentModerationController::class, 'update'])
                    ->middleware('permission:cms.comments.moderate');

                Route::apiResource('media', MediaController::class)
                    ->only(['index', 'store', 'update', 'destroy'])
                    ->middleware('permission:cms.media.manage');

                Route::apiResource('redirects', RedirectController::class)
                    ->except(['show'])
                    ->middleware('permission:seo.redirects.manage');

                Route::get('taxonomies', [AdminTaxonomyController::class, 'index'])
                    ->middleware('permission:cms.taxonomy.manage');
                Route::post('taxonomies/{taxonomy}/terms', [AdminTaxonomyController::class, 'storeTerm'])
                    ->middleware('permission:cms.taxonomy.manage');
                Route::put('terms/{termTaxonomy}', [AdminTaxonomyController::class, 'updateTerm'])
                    ->middleware('permission:cms.taxonomy.manage');
                Route::delete('terms/{termTaxonomy}', [AdminTaxonomyController::class, 'destroyTerm'])
                    ->middleware('permission:cms.taxonomy.manage');

                Route::get('settings/{group}', [SettingsController::class, 'group'])
                    ->middleware('permission:settings.manage');
                Route::put('settings', [SettingsController::class, 'update'])
                    ->middleware('permission:settings.manage');

                Route::apiResource('roles', RoleController::class)
                    ->except(['show'])
                    ->middleware('permission:roles.manage');
                Route::put('users/{user}/roles', [RoleController::class, 'assignRoles'])
                    ->middleware('permission:roles.manage');
                Route::post('users/{user}/permissions/grant', [RoleController::class, 'grantPermission'])
                    ->middleware('permission:roles.manage');
                Route::post('users/{user}/permissions/deny', [RoleController::class, 'denyPermission'])
                    ->middleware('permission:roles.manage');

                Route::get('notification-campaigns', [NotificationCampaignController::class, 'index'])
                    ->middleware('permission:notifications.manage');
                Route::post('notification-campaigns', [NotificationCampaignController::class, 'store'])
                    ->middleware('permission:notifications.manage');
                Route::post(
                    'notification-campaigns/{campaign}/dispatch',
                    [NotificationCampaignController::class, 'dispatch'],
                )->middleware('permission:notifications.manage');

                Route::get('app-versions', [AppVersionController::class, 'index'])
                    ->middleware('permission:app_versions.manage');
                Route::put('app-versions/{appVersion}', [AppVersionController::class, 'update'])
                    ->middleware('permission:app_versions.manage');
            });
        });
    });
