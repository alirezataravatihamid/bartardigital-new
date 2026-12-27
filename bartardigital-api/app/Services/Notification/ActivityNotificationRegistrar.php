<?php

declare(strict_types=1);

namespace App\Services\Notification;

use App\Models\CmsComment;
use App\Models\SellerShipment;
use App\Models\SellerReview;
use App\Models\ProductAnswer;
use App\Models\InventoryMovement;
use App\Models\MarketingContact;
use App\Models\CustomerAddress;
use App\Models\CouponUsage;
use App\Models\CmsContentLike;
use App\Models\CmsContent;
use App\Models\CmsNewsletterSubscriber;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\PriceAlert;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductReview;
use App\Models\Seller;
use App\Models\SellerProductRequest;
use App\Models\SellerReturnRequest;
use App\Models\SellerSettlement;
use App\Models\User;
use App\Models\WalletTransaction;

final class ActivityNotificationRegistrar
{
    public function __construct(private readonly NotificationDispatcher $notifications) {}

    public function register(): void
    {
        User::created(function (User $user): void {
            $this->notifications->admins('user.created', 'کاربر جدید', "حساب {$user->name} ایجاد شد.", [
                'action_url' => '/customers', 'entity_type' => 'user', 'entity_id' => $user->id,
            ]);
        });
        User::updated(function (User $user): void {
            if (! $user->wasChanged(['name', 'email', 'mobile', 'is_active'])) return;
            $this->notifications->admins('user.updated', 'حساب کاربری بروزرسانی شد', "اطلاعات حساب {$user->name} تغییر کرد.", [
                'action_url' => '/customers', 'entity_type' => 'user', 'entity_id' => $user->id,
            ], false);
        });
        User::deleted(fn (User $user) => $this->notifications->admins(
            'user.deleted', 'حساب کاربری حذف شد', "حساب {$user->name} به سطل زباله منتقل شد.",
            ['action_url' => '/customers', 'entity_type' => 'user', 'entity_id' => $user->id, 'severity' => 'warning'], false,
        ));

        Order::created(function (Order $order): void {
            $this->notifications->admins('order.created', 'سفارش جدید', "سفارش {$order->number} به مبلغ ".number_format((int) $order->grand_total).' تومان ثبت شد.', [
                'action_url' => '/orders', 'entity_type' => 'order', 'entity_id' => $order->id, 'severity' => 'success',
            ]);
            if ($order->user) {
                $this->notifications->user($order->user, 'order.created', 'سفارش شما ثبت شد', "سفارش {$order->number} با موفقیت ثبت شد.", [
                    'action_url' => '/account/orders', 'entity_type' => 'order', 'entity_id' => $order->id, 'severity' => 'success',
                ]);
            }
        });

        Order::updated(function (Order $order): void {
            $changed = array_intersect(array_keys($order->getChanges()), ['status', 'payment_status', 'tracking_code']);
            if ($changed === []) return;
            $status = (string) $order->status;
            $this->notifications->admins('order.updated', 'تغییر وضعیت سفارش', "سفارش {$order->number} بروزرسانی شد: {$status}", [
                'action_url' => '/orders', 'entity_type' => 'order', 'entity_id' => $order->id,
            ]);
            if ($order->user) {
                $this->notifications->user($order->user, 'order.updated', 'وضعیت سفارش تغییر کرد', "وضعیت سفارش {$order->number} به {$status} تغییر کرد.", [
                    'action_url' => '/account/orders', 'entity_type' => 'order', 'entity_id' => $order->id,
                ]);
            }
        });

        PaymentTransaction::created(fn (PaymentTransaction $row) => $this->notifications->admins(
            'payment.created', 'رویداد پرداخت', 'یک تراکنش پرداخت جدید ثبت شد.',
            ['action_url' => '/orders', 'entity_type' => 'payment', 'entity_id' => $row->id, 'severity' => 'success'],
        ));
        PaymentTransaction::updated(function (PaymentTransaction $row): void {
            if (! $row->wasChanged('status')) return;
            $status = match ((string) $row->status) {
                'paid', 'success', 'succeeded', 'verified' => 'موفق',
                'failed', 'cancelled', 'canceled' => 'ناموفق',
                default => (string) $row->status,
            };
            $severity = in_array((string) $row->status, ['paid', 'success', 'succeeded', 'verified'], true) ? 'success' : 'warning';
            $this->notifications->admins('payment.updated', 'وضعیت پرداخت تغییر کرد', "وضعیت تراکنش پرداخت به {$status} تغییر کرد.", [
                'action_url' => '/orders', 'entity_type' => 'payment', 'entity_id' => $row->id, 'severity' => $severity,
            ]);
            $order = $row->order;
            if ($order?->user) {
                $this->notifications->user($order->user, 'payment.updated', 'وضعیت پرداخت سفارش', "پرداخت سفارش {$order->number}: {$status}", [
                    'action_url' => '/account/orders', 'entity_type' => 'payment', 'entity_id' => $row->id, 'severity' => $severity,
                ]);
            }
        });

        ProductReview::created(fn (ProductReview $row) => $this->notifications->admins(
            'review.created', 'دیدگاه محصول جدید', "{$row->author_name} یک دیدگاه جدید ثبت کرد.",
            ['action_url' => '/products/reviews', 'entity_type' => 'product_review', 'entity_id' => $row->id],
        ));
        ProductQuestion::created(fn (ProductQuestion $row) => $this->notifications->admins(
            'question.created', 'پرسش جدید محصول', "{$row->author_name} یک پرسش جدید ثبت کرد.",
            ['action_url' => '/products/questions', 'entity_type' => 'product_question', 'entity_id' => $row->id],
        ));
        ProductAnswer::created(function (ProductAnswer $row): void {
            $this->notifications->admins('answer.created', 'پاسخ جدید محصول', "{$row->author_name} به یک پرسش محصول پاسخ داد.", [
                'action_url' => '/products/questions', 'entity_type' => 'product_answer', 'entity_id' => $row->id,
            ], false);
            $question = $row->question;
            if ($question?->user && $row->status === 'approved') {
                $this->notifications->user($question->user, 'question.answered', 'پرسش شما پاسخ گرفت', 'برای پرسش شما درباره محصول یک پاسخ جدید منتشر شد.', [
                    'action_url' => $question->product?->slug ? '/product/'.$question->product->slug.'#questions' : '/account',
                    'entity_type' => 'product_question', 'entity_id' => $question->id,
                ]);
            }
        });
        CmsComment::created(fn (CmsComment $row) => $this->notifications->admins(
            'comment.created', 'دیدگاه جدید مجله', "{$row->author_name} برای یک مطلب دیدگاه ثبت کرد.",
            ['action_url' => '/content/comments', 'entity_type' => 'cms_comment', 'entity_id' => $row->id],
        ));

        SellerProductRequest::created(fn (SellerProductRequest $row) => $this->notifications->admins(
            'seller.product-request.created', 'درخواست کالای فروشنده', "درخواست «{$row->name}» نیاز به بررسی دارد.",
            ['action_url' => '/sellers/requests', 'entity_type' => 'seller_product_request', 'entity_id' => $row->id, 'severity' => 'warning'],
        ));
        SellerReturnRequest::created(fn (SellerReturnRequest $row) => $this->notifications->admins(
            'return.created', 'درخواست مرجوعی جدید', 'یک درخواست مرجوعی جدید ثبت شد.',
            ['action_url' => '/orders', 'entity_type' => 'return_request', 'entity_id' => $row->id, 'severity' => 'warning'],
        ));
        SellerReturnRequest::updated(function (SellerReturnRequest $row): void {
            if (! $row->wasChanged('status')) return;
            if ($row->user) {
                $this->notifications->user($row->user, 'return.updated', 'وضعیت مرجوعی تغییر کرد', "وضعیت درخواست مرجوعی شما به {$row->status} تغییر کرد.", [
                    'action_url' => '/account/returns', 'entity_type' => 'return_request', 'entity_id' => $row->id,
                ]);
            }
            $this->notifications->admins('return.updated', 'تغییر وضعیت مرجوعی', "وضعیت یک مرجوعی به {$row->status} تغییر کرد.", [
                'action_url' => '/orders', 'entity_type' => 'return_request', 'entity_id' => $row->id,
            ]);
        });

        Inventory::updated(function (Inventory $row): void {
            if (! $row->wasChanged(['quantity', 'reserved_quantity', 'low_stock_threshold'])) return;
            if ($row->availableQuantity() > (int) $row->low_stock_threshold) return;
            $this->notifications->admins('inventory.low', 'هشدار موجودی', 'موجودی یک کالا به حد هشدار رسیده است.', [
                'action_url' => '/operations/warehouses', 'entity_type' => 'inventory', 'entity_id' => $row->id, 'severity' => 'warning',
            ]);
        });

        Product::created(fn (Product $row) => $this->notifications->admins(
            'product.created', 'محصول جدید', "محصول «{$row->name}» ایجاد شد.",
            ['action_url' => "/products/{$row->id}/edit", 'entity_type' => 'product', 'entity_id' => $row->id], false,
        ));
        Product::updated(function (Product $row): void {
            if (! $row->wasChanged(['name', 'status', 'category_id', 'brand_id', 'is_featured', 'sale_ends_at'])) return;
            $this->notifications->admins('product.updated', 'محصول بروزرسانی شد', "«{$row->name}» تغییر کرد.", [
                'action_url' => "/products/{$row->id}/edit", 'entity_type' => 'product', 'entity_id' => $row->id,
            ], false);
        });
        Product::deleted(fn (Product $row) => $this->notifications->admins(
            'product.deleted', 'محصول به سطل زباله رفت', "«{$row->name}» حذف شد و قابل بازیابی است.",
            ['action_url' => '/products', 'entity_type' => 'product', 'entity_id' => $row->id, 'severity' => 'warning'], false,
        ));

        CmsContent::created(fn (CmsContent $row) => $this->notifications->admins(
            'content.created', 'محتوای جدید', "محتوای «{$row->title}» ایجاد شد.",
            ['action_url' => "/content/posts/{$row->id}", 'entity_type' => 'cms_content', 'entity_id' => $row->id], false,
        ));
        CmsContent::updated(function (CmsContent $row): void {
            if (! $row->wasChanged(['title', 'status', 'published_at'])) return;
            $this->notifications->admins('content.updated', 'محتوا بروزرسانی شد', "«{$row->title}» بروزرسانی شد.", [
                'action_url' => "/content/posts/{$row->id}", 'entity_type' => 'cms_content', 'entity_id' => $row->id,
            ], false);
        });
        CmsContent::deleted(fn (CmsContent $row) => $this->notifications->admins(
            'content.deleted', 'محتوا به سطل زباله رفت', "«{$row->title}» حذف شد و قابل بازیابی است.",
            ['action_url' => '/content/posts', 'entity_type' => 'cms_content', 'entity_id' => $row->id, 'severity' => 'warning'], false,
        ));
        CmsNewsletterSubscriber::created(fn (CmsNewsletterSubscriber $row) => $this->notifications->admins(
            'newsletter.subscribed', 'عضو جدید خبرنامه', "{$row->email} در خبرنامه ثبت شد.",
            ['action_url' => '/content/newsletter', 'entity_type' => 'newsletter_subscriber', 'entity_id' => $row->id], false,
        ));
        MarketingContact::created(fn (MarketingContact $row) => $this->notifications->admins(
            'marketing.contact.created', 'مخاطب بازاریابی جدید', "یک مخاطب جدید از مسیر {$row->source} ثبت شد.",
            ['action_url' => '/marketing/contacts', 'entity_type' => 'marketing_contact', 'entity_id' => $row->id], false,
        ));
        PriceAlert::created(fn (PriceAlert $row) => $this->notifications->admins(
            'price-alert.created', 'درخواست اطلاع از قیمت', 'یک درخواست جدید برای اطلاع از قیمت یا موجودی ثبت شد.',
            ['action_url' => '/products', 'entity_type' => 'price_alert', 'entity_id' => $row->id], false,
        ));

        Seller::created(fn (Seller $row) => $this->notifications->admins(
            'seller.created', 'فروشنده جدید', "فروشنده «{$row->name}» ایجاد شد.",
            ['action_url' => '/sellers', 'entity_type' => 'seller', 'entity_id' => $row->id, 'severity' => 'success'],
        ));
        Seller::updated(function (Seller $row): void {
            if (! $row->wasChanged(['status', 'commission_rate', 'performance_badge'])) return;
            $this->notifications->admins('seller.updated', 'فروشنده بروزرسانی شد', "اطلاعات عملیاتی «{$row->name}» تغییر کرد.", [
                'action_url' => '/sellers', 'entity_type' => 'seller', 'entity_id' => $row->id,
            ], false);
        });
        SellerSettlement::created(fn (SellerSettlement $row) => $this->notifications->admins(
            'settlement.created', 'تسویه جدید فروشنده', "تسویه {$row->reference} به مبلغ ".number_format((int) $row->net_amount).' تومان ایجاد شد.',
            ['action_url' => '/sellers/settlements', 'entity_type' => 'seller_settlement', 'entity_id' => $row->id, 'severity' => 'warning'],
        ));
        SellerSettlement::updated(function (SellerSettlement $row): void {
            if (! $row->wasChanged('status')) return;
            $this->notifications->admins('settlement.updated', 'وضعیت تسویه تغییر کرد', "تسویه {$row->reference} به {$row->status} تغییر کرد.", [
                'action_url' => '/sellers/settlements', 'entity_type' => 'seller_settlement', 'entity_id' => $row->id,
            ]);
        });

        CmsContentLike::created(function (CmsContentLike $row): void {
            $title = $row->content?->title ?: 'یک مطلب';
            $this->notifications->admins('content.liked', 'پسند جدید مجله', "«{$title}» یک پسند جدید گرفت.", [
                'action_url' => $row->content?->slug ? '/content/posts/'.$row->content_id : '/content/posts',
                'entity_type' => 'cms_content_like', 'entity_id' => $row->content_id,
            ], false);
        });

        CustomerAddress::created(fn (CustomerAddress $row) => $this->notifications->admins(
            'customer.address.created', 'آدرس جدید مشتری', "یک آدرس جدید در {$row->city} ثبت شد.",
            ['action_url' => '/customers', 'entity_type' => 'customer_address', 'entity_id' => $row->id], false,
        ));

        CouponUsage::created(fn (CouponUsage $row) => $this->notifications->admins(
            'coupon.used', 'استفاده از کد تخفیف', 'یک کد تخفیف در سفارش استفاده شد.',
            ['action_url' => '/marketing/coupons', 'entity_type' => 'coupon_usage', 'entity_id' => $row->id], false,
        ));

        InventoryMovement::created(function (InventoryMovement $row): void {
            $this->notifications->admins('inventory.movement', 'گردش جدید انبار', 'یک گردش موجودی در انبار ثبت شد.', [
                'action_url' => '/operations/warehouses', 'entity_type' => 'inventory_movement', 'entity_id' => $row->id,
                'meta' => ['type' => $row->type, 'quantity_delta' => $row->quantity_delta],
            ], false);
        });

        SellerReview::created(fn (SellerReview $row) => $this->notifications->admins(
            'seller.review.created', 'ارزیابی جدید فروشنده', 'یک مشتری برای فروشنده امتیاز ثبت کرد.',
            ['action_url' => '/sellers', 'entity_type' => 'seller_review', 'entity_id' => $row->id], false,
        ));

        SellerShipment::created(fn (SellerShipment $row) => $this->notifications->admins(
            'shipment.created', 'ارسال فروشنده ایجاد شد', 'یک رکورد ارسال جدید برای سفارش ثبت شد.',
            ['action_url' => '/orders', 'entity_type' => 'seller_shipment', 'entity_id' => $row->id], false,
        ));
        SellerShipment::updated(function (SellerShipment $row): void {
            if (! $row->wasChanged(['status', 'tracking_code'])) return;
            $this->notifications->admins('shipment.updated', 'وضعیت ارسال تغییر کرد', 'اطلاعات ارسال یک سفارش بروزرسانی شد.', [
                'action_url' => '/orders', 'entity_type' => 'seller_shipment', 'entity_id' => $row->id,
            ]);
            $order = $row->order;
            if ($order?->user) {
                $this->notifications->user($order->user, 'shipment.updated', 'بروزرسانی ارسال سفارش', "ارسال سفارش {$order->number} بروزرسانی شد.", [
                    'action_url' => '/account/orders', 'entity_type' => 'seller_shipment', 'entity_id' => $row->id,
                ]);
            }
        });

        WalletTransaction::created(function (WalletTransaction $row): void {
            if ($row->user) {
                $verb = $row->direction === 'credit' ? 'افزایش' : 'کاهش';
                $this->notifications->user($row->user, 'wallet.transaction', 'تراکنش کیف پول', "موجودی کیف پول شما {$verb} یافت: ".number_format((int) $row->amount).' تومان.', [
                    'action_url' => '/account/wallet', 'entity_type' => 'wallet_transaction', 'entity_id' => $row->id,
                ], false);
            }
            $this->notifications->admins('wallet.transaction', 'تراکنش کیف پول', 'یک تراکنش جدید کیف پول ثبت شد.', [
                'action_url' => '/customers', 'entity_type' => 'wallet_transaction', 'entity_id' => $row->id,
            ], false);
        });
    }
}
