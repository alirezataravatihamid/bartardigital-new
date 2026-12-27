"use client";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { api, StorefrontValidationError } from "@/lib/api";
import type { CartPayload } from "@/types/api";
import { toman } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { SmartImage } from "@/components/SmartImage";
import { iranProvinces, provinceCities } from "@/data/iranLocations";
import { getStoredLocation, storeLocation } from "@/lib/location";

const checkoutPreview = process.env.NEXT_PUBLIC_STOREFRONT_PREVIEW === "1";

type DeliveryOption = {
  slot_id: string;
  date: string;
  label: string;
  starts_at: string;
  ends_at: string;
  extra_cost: number;
};
type Shipping = {
  id: string;
  name: string;
  code?: string;
  description?: string | null;
  cost: number;
  free_above?: number | null;
  estimated_days_min?: number | null;
  estimated_days_max?: number | null;
  same_day?: boolean;
  cutoff_time?: string | null;
  delivery_options?: DeliveryOption[];
};
type Options = {
  shipping_zone?: { id: string; name: string } | null;
  shipping_methods: Shipping[];
  payment_methods: Array<{ code: string; name: string }>;
  wallet?: { balance: number; status: string } | null;
  cart_handling_days?: number;
};
const faDate = (value: string) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("fa-IR", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
export default function CheckoutPage() {
  const [cart, setCart] = useState<CartPayload["data"] | null>(null),
    [options, setOptions] = useState<Options>({
      shipping_methods: [],
      payment_methods: [],
    }),
    [shippingId, setShippingId] = useState(""),
    [delivery, setDelivery] = useState<DeliveryOption | null>(null),
    [busy, setBusy] = useState(false),
    [optionsBusy, setOptionsBusy] = useState(false),
    [promoBusy, setPromoBusy] = useState(false),
    [promotion, setPromotion] = useState<{
      discount_total: number;
      applied: Array<{ label: string; discount: number }>;
      suggestions: Array<{
        id: string;
        code?: string | null;
        label: string;
        eligible: boolean;
        discount: number;
        reason?: string | null;
      }>;
    } | null>(null),
    [error, setError] = useState(""),
    [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({}),
    [success, setSuccess] = useState<{
      number: string;
      grand_total: number;
    } | null>(null);
  const [form, setForm] = useState({
    customer_name: "",
    mobile: "",
    email: "",
    province: "",
    city: "",
    address: "",
    postal_code: "",
    coupon_code: "",
    customer_note: "",
    payment_method: "manual",
    use_wallet: false,
    wallet_amount: null as number | null,
  });
  useEffect(() => {
    const selected = getStoredLocation();
    const customer = window.localStorage.getItem("bd_customer_token")
      ? api.me().catch(() => null)
      : Promise.resolve(null);
    Promise.all([api.cart(), customer])
      .then(([payload, me]) => {
        setCart(payload.data);
        if (selected)
          setForm((f) => ({
            ...f,
            province: f.province || selected.province,
            city: f.city || selected.city,
          }));
        if (me?.data)
          setForm((f) => ({
            ...f,
            customer_name: me.data.name || "",
            mobile: me.data.mobile || "",
            email: me.data.email || "",
          }));
        if (!payload.data.items.length) return null;
        return api
          .promotionPreview()
          .then((p) => setPromotion(p))
          .catch(() => null);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "اطلاعات سبد دریافت نشد."),
      );
  }, []);
  useEffect(() => {
    if (!cart?.items.length) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setOptionsBusy(true);
      api
        .checkoutOptions({
          province: form.province,
          city: form.city,
          postal_code: form.postal_code,
        })
        .then((next) => {
          if (!active) return;
          setOptions(next as Options);
          setShippingId((current) =>
            next.shipping_methods.some((x) => x.id === current)
              ? current
              : next.shipping_methods[0]?.id || "",
          );
          setDelivery(null);
        })
        .catch((e) => {
          if (active)
            setError(
              e instanceof Error ? e.message : "روش‌های ارسال دریافت نشد.",
            );
        })
        .finally(() => {
          if (active) setOptionsBusy(false);
        });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [form.province, form.city, form.postal_code, cart?.items.length]);
  const shipping = options.shipping_methods.find((x) => x.id === shippingId);
  const promoDiscount = promotion?.discount_total || 0;
  const discountedSubtotal = Math.max(0, (cart?.subtotal || 0) - promoDiscount);
  const baseShipping = useMemo(
    () =>
      shipping && cart
        ? shipping.free_above && discountedSubtotal >= shipping.free_above
          ? 0
          : shipping.cost
        : 0,
    [shipping, cart, discountedSubtotal],
  );
  const shippingCost = baseShipping + (delivery?.extra_cost || 0);
  const walletUse =
    form.use_wallet && options.wallet?.status === "active"
      ? Math.min(
          form.wallet_amount ?? options.wallet.balance,
          options.wallet.balance,
          Math.max(0, (cart?.subtotal || 0) - promoDiscount) + shippingCost,
        )
      : 0;
  const payable = Math.max(
    0,
    (cart?.subtotal || 0) - promoDiscount + shippingCost - walletUse,
  );
  const err = (key: string) => fieldErrors[key]?.[0] || "";
  const invalid = (key: string) => (err(key) ? "is-invalid" : "");
  const patch = <K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: [] }));
  };
  async function applyPromotion(code = form.coupon_code) {
    setPromoBusy(true);
    setFieldErrors((current) => ({ ...current, coupon_code: [] }));
    try {
      const preview = await api.promotionPreview(code);
      setPromotion(preview);
    } catch (e) {
      if (e instanceof StorefrontValidationError) setFieldErrors(e.errors);
      setError(e instanceof Error ? e.message : "اعمال تخفیف انجام نشد.");
    } finally {
      setPromoBusy(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (checkoutPreview) return;
    setBusy(true);
    setError("");
    setFieldErrors({});
    const local: Record<string, string[]> = {};
    if (!form.customer_name.trim())
      local.customer_name = ["نام تحویل‌گیرنده الزامی است."];
    if (!/^09\d{9}$/.test(form.mobile.replace(/\s/g, "")))
      local.mobile = ["شماره موبایل معتبر وارد کنید."];
    if (!form.province.trim())
      local["shipping_address.province"] = ["استان را وارد کنید."];
    if (!form.city.trim())
      local["shipping_address.city"] = ["شهر را وارد کنید."];
    if (!form.address.trim())
      local["shipping_address.address"] = ["آدرس کامل الزامی است."];
    if (!shippingId) local.shipping_method_id = ["روش ارسال را انتخاب کنید."];
    if (shipping?.delivery_options?.length && !delivery)
      local.delivery_slot_id = ["تاریخ و ساعت تحویل را انتخاب کنید."];
    if (Object.keys(local).length) {
      setFieldErrors(local);
      setError("فیلدهای مشخص‌شده را اصلاح کنید.");
      setBusy(false);
      return;
    }
    try {
      const result = await api.checkout({
        customer_name: form.customer_name,
        mobile: form.mobile,
        email: form.email || null,
        shipping_address: {
          province: form.province,
          city: form.city,
          address: form.address,
          postal_code: form.postal_code || null,
        },
        shipping_method_id: shippingId,
        delivery_slot_id: delivery?.slot_id || null,
        delivery_date: delivery?.date || null,
        coupon_code: form.coupon_code || null,
        payment_method: form.payment_method,
        use_wallet: form.use_wallet,
        wallet_amount: form.use_wallet
          ? (form.wallet_amount ?? options.wallet?.balance ?? 0)
          : 0,
        customer_note: form.customer_note || null,
      });
      setSuccess({
        number: result.data.number,
        grand_total: result.data.grand_total,
      });
      window.dispatchEvent(new CustomEvent("bd-cart-changed"));
    } catch (e) {
      if (e instanceof StorefrontValidationError) setFieldErrors(e.errors);
      setError(e instanceof Error ? e.message : "ثبت سفارش انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  if (success)
    return (
      <div className="container page">
        <section className="checkoutSuccess proCheckoutSuccess">
          <span>
            <Icon name="check" />
          </span>
          <h1>سفارش شما ثبت شد</h1>
          <p>
            شماره سفارش <b>{success.number}</b>
          </p>
          <strong>{toman(success.grand_total)}</strong>
          <div>
            <Link className="primary" href="/account">
              پیگیری سفارش
            </Link>
            <Link className="secondary" href="/">
              بازگشت به فروشگاه
            </Link>
          </div>
        </section>
      </div>
    );
  if (!cart)
    return (
      <div className="container page">
        <div className="checkoutSkeleton">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  if (!cart.items.length)
    return (
      <div className="container page">
        <div className="emptyCart">
          <i>
            <Icon name="cart" />
          </i>
          <h2>سبد خرید خالی است</h2>
          <Link className="primary" href="/products">
            مشاهده محصولات
          </Link>
        </div>
      </div>
    );
  return (
    <div className="container page proCheckoutPage">
      <div className="checkoutSteps">
        <span className="done">
          <i>
            <Icon name="check" />
          </i>
          سبد خرید
        </span>
        <b />
        <span className="active">
          <i>۲</i>آدرس و ارسال
        </span>
        <b />
        <span>
          <i>۳</i>پرداخت و ثبت
        </span>
      </div>
      <div className="sectionHead">
        <div>
          <h1>تکمیل سفارش</h1>
        </div>
      </div>
      {checkoutPreview ? <p className="checkoutPreviewNotice" role="status">پیش‌نمایش خرید · ثبت سفارش و پرداخت در این محیط غیرفعال است.</p> : null}
      {error ? (
        <button
          type="button"
          className="formAlert"
          onClick={() => setError("")}
        >
          {error}
        </button>
      ) : null}
      <form
        className="checkoutLayout proCheckoutLayout"
        onSubmit={submit}
        noValidate
      >
        <section className="checkoutForm proCheckoutForm" aria-label="اطلاعات ارسال و پرداخت">
          <section className="checkoutSection">
            <header>
              <i>۱</i>
              <div>
                <h2>تحویل‌گیرنده و آدرس</h2>
                <p>اطلاعات دقیق برای محاسبه روش‌های ارسال.</p>
              </div>
            </header>
            <div className="checkoutGrid">
              <label>
                نام و نام خانوادگی
                <input
                  className={invalid("customer_name")}
                  value={form.customer_name}
                  onChange={(e) => patch("customer_name", e.target.value)}
                />
                <span className="invalid-feedback">{err("customer_name")}</span>
              </label>
              <label>
                شماره موبایل
                <input
                  dir="ltr"
                  className={invalid("mobile")}
                  value={form.mobile}
                  onChange={(e) => patch("mobile", e.target.value)}
                  placeholder="09123456789"
                />
                <span className="invalid-feedback">{err("mobile")}</span>
              </label>
              <label>
                ایمیل
                <input
                  dir="ltr"
                  type="email"
                  value={form.email}
                  onChange={(e) => patch("email", e.target.value)}
                />
              </label>
              <label>
                استان
                <select
                  className={invalid("shipping_address.province")}
                  value={form.province}
                  onChange={(e) => {
                    patch("province", e.target.value);
                    patch("city", "");
                  }}
                >
                  <option value="">انتخاب استان</option>
                  {iranProvinces.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <span className="invalid-feedback">
                  {err("shipping_address.province")}
                </span>
              </label>
              <label>
                شهر
                <select
                  className={invalid("shipping_address.city")}
                  value={form.city}
                  disabled={!form.province}
                  onChange={(e) => {
                    patch("city", e.target.value);
                    if (form.province && e.target.value)
                      storeLocation({
                        province: form.province,
                        city: e.target.value,
                      });
                  }}
                >
                  <option value="">انتخاب شهر</option>
                  {provinceCities(form.province).map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <span className="invalid-feedback">
                  {err("shipping_address.city")}
                </span>
              </label>
              <label>
                کد پستی
                <input
                  dir="ltr"
                  value={form.postal_code}
                  onChange={(e) => patch("postal_code", e.target.value)}
                />
              </label>
              <label className="full">
                آدرس کامل
                <textarea
                  rows={4}
                  className={invalid("shipping_address.address")}
                  value={form.address}
                  onChange={(e) => patch("address", e.target.value)}
                />
                <span className="invalid-feedback">
                  {err("shipping_address.address")}
                </span>
              </label>
            </div>
          </section>
          <section className="checkoutSection">
            <header>
              <i>۲</i>
              <div>
                <h2>روش ارسال</h2>
                <p>
                  {options.shipping_zone
                    ? `محدوده تشخیص‌داده‌شده: ${options.shipping_zone.name}`
                    : form.city
                      ? "برای این شهر Zone اختصاصی پیدا نشد؛ روش‌های عمومی نمایش داده می‌شوند."
                      : "با واردکردن شهر، روش‌های قابل استفاده نمایش داده می‌شوند."}
                </p>
              </div>
            </header>
            {optionsBusy ? (
              <div className="shippingSkeleton">
                <span />
                <span />
              </div>
            ) : (
              <div className="shippingChoices proShippingChoices">
                {options.shipping_methods.map((item) => (
                  <label
                    className={shippingId === item.id ? "active" : ""}
                    key={item.id}
                  >
                    <input
                      type="radio"
                      name="shipping"
                      checked={shippingId === item.id}
                      onChange={() => {
                        setShippingId(item.id);
                        setDelivery(null);
                      }}
                    />
                    <i>
                      {item.same_day ? (
                        <Icon name="flash" />
                      ) : (
                        <Icon name="truck" />
                      )}
                    </i>
                    <span>
                      <b>{item.name}</b>
                      <small>
                        {item.description ||
                          `${item.estimated_days_min ?? 0} تا ${item.estimated_days_max ?? 0} روز کاری`}
                        {item.same_day ? " · ارسال فوری" : ""}
                      </small>
                    </span>
                    <strong>
                      {item.free_above && discountedSubtotal >= item.free_above
                        ? "رایگان"
                        : toman(item.cost)}
                    </strong>
                  </label>
                ))}
                {!options.shipping_methods.length ? (
                  <div className="emptyMini">
                    برای شهر انتخاب‌شده روش ارسالی فعال نیست.
                  </div>
                ) : null}
              </div>
            )}
            <span className="invalid-feedback always">
              {err("shipping_method_id")}
            </span>
          </section>
          {shipping?.delivery_options?.length ? (
            <section className="checkoutSection">
              <header>
                <i>۳</i>
                <div>
                  <h2>زمان تحویل</h2>
                  <p>روز و بازه‌ای که برای شما مناسب است انتخاب کنید.</p>
                </div>
              </header>
              <div className="deliveryDateGrid">
                {shipping.delivery_options.map((option) => (
                  <button
                    type="button"
                    className={
                      delivery?.slot_id === option.slot_id &&
                      delivery.date === option.date
                        ? "active"
                        : ""
                    }
                    key={`${option.slot_id}-${option.date}`}
                    onClick={() => setDelivery(option)}
                  >
                    <span>
                      <b>{faDate(option.date)}</b>
                      <small>{option.label}</small>
                    </span>
                    <strong>
                      {option.starts_at} تا {option.ends_at}
                    </strong>
                    {option.extra_cost ? (
                      <em>+ {toman(option.extra_cost)}</em>
                    ) : (
                      <em>بدون هزینه اضافه</em>
                    )}
                  </button>
                ))}
              </div>
              <span className="invalid-feedback always">
                {err("delivery_slot_id") || err("delivery_date")}
              </span>
            </section>
          ) : null}
          <section className="checkoutSection">
            <header>
              <i>۴</i>
              <div>
                <h2>تخفیف، کیف پول و پرداخت</h2>
                <p>کدهای عمومی یا اختصاصی حساب شما قابل استفاده‌اند.</p>
              </div>
            </header>
            <div className="checkoutGrid">
              <label>
                کد تخفیف
                <div className="couponApplyRow">
                  <input
                    dir="ltr"
                    className={invalid("coupon_code")}
                    value={form.coupon_code}
                    onChange={(e) =>
                      patch("coupon_code", e.target.value.toUpperCase())
                    }
                    placeholder="BARTAR20"
                  />
                  <button
                    type="button"
                    className="secondary"
                    disabled={promoBusy}
                    onClick={() => void applyPromotion()}
                  >
                    {promoBusy ? "…" : "اعمال"}
                  </button>
                </div>
                <span className="invalid-feedback">{err("coupon_code")}</span>
              </label>
              <label>
                روش پرداخت
                <select
                  value={form.payment_method}
                  onChange={(e) => patch("payment_method", e.target.value)}
                >
                  {options.payment_methods.map((p) => (
                    <option value={p.code} key={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                یادداشت سفارش
                <textarea
                  rows={3}
                  value={form.customer_note}
                  onChange={(e) => patch("customer_note", e.target.value)}
                  placeholder="توضیحی برای آماده‌سازی یا تحویل…"
                />
              </label>
            </div>
            {promotion?.applied?.length ? (
              <div className="appliedPromotions">
                {promotion.applied.map((item, index) => (
                  <div key={`${item.label}-${index}`}>
                    <span>
                      <Icon name="check" /> {item.label}
                    </span>
                    <strong>− {toman(item.discount)}</strong>
                  </div>
                ))}
              </div>
            ) : null}
            {promotion?.suggestions?.some((item) => !item.eligible) ? (
              <div className="promotionSuggestions">
                <b>پیشنهادهای تخفیف</b>
                {promotion.suggestions
                  .filter((item) => !item.eligible)
                  .slice(0, 3)
                  .map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        if (item.code) {
                          patch("coupon_code", item.code);
                          void applyPromotion(item.code);
                        }
                      }}
                    >
                      <span>{item.label}</span>
                      <small>
                        {item.reason || "شرایط این پیشنهاد را کامل کنید."}
                      </small>
                      {item.code ? <code>{item.code}</code> : null}
                    </button>
                  ))}
              </div>
            ) : null}
            {options.wallet ? (
              <div
                className={`walletCheckout ${form.use_wallet ? "active" : ""}`}
              >
                <label className="switchRow">
                  <input
                    type="checkbox"
                    checked={form.use_wallet}
                    disabled={
                      options.wallet.status !== "active" ||
                      options.wallet.balance <= 0
                    }
                    onChange={(e) => patch("use_wallet", e.target.checked)}
                  />
                  <span>
                    <b>استفاده از کیف پول</b>
                    <small>موجودی: {toman(options.wallet.balance)}</small>
                  </span>
                </label>
                {form.use_wallet ? (
                  <label>
                    مبلغ مصرف از کیف پول
                    <input
                      inputMode="numeric"
                      value={new Intl.NumberFormat("en-US").format(
                        form.wallet_amount ?? options.wallet.balance,
                      )}
                      onChange={(e) =>
                        patch(
                          "wallet_amount",
                          Number(e.target.value.replace(/,/g, "")) || 0,
                        )
                      }
                    />
                  </label>
                ) : null}
              </div>
            ) : (
              <div className="loginWalletHint">
                <Link href="/account">وارد حساب شوید</Link> تا از موجودی کیف پول
                استفاده کنید.
              </div>
            )}
          </section>
        </section>
        <aside className="cartSummary checkoutSummary proCheckoutSummary">
          <h3>خلاصه سفارش</h3>
          <div className="summaryProducts">
            {cart.items.map((item) => (
              <article key={item.id}>
                <SmartImage
                  src={item.product.thumbnail_path}
                  alt={item.product.name}
                />
                <div>
                  <b>{item.product.name}</b>
                  <small>
                    {item.variant.name} ×{" "}
                    {item.quantity.toLocaleString("fa-IR")}
                  </small>
                  {item.warranty ? (
                    <small>
                      <Icon name="shield" /> {item.warranty.name}
                    </small>
                  ) : null}
                </div>
                <strong>{toman(item.line_total)}</strong>
              </article>
            ))}
          </div>
          <hr />
          <div>
            <small>قیمت کالاها</small>
            <span>{toman(cart.products_subtotal ?? cart.subtotal)}</span>
          </div>
          {(cart.warranty_total || 0) > 0 ? (
            <div>
              <small>گارانتی</small>
              <span>{toman(cart.warranty_total || 0)}</span>
            </div>
          ) : null}
          <div>
            <small>ارسال</small>
            <span>
              {shippingCost ? toman(shippingCost) : shippingId ? "رایگان" : "—"}
            </span>
          </div>
          {promoDiscount > 0 ? (
            <div className="summaryDiscount">
              <small>تخفیف کمپین</small>
              <span>− {toman(promoDiscount)}</span>
            </div>
          ) : null}
          {walletUse > 0 ? (
            <div className="summaryDiscount">
              <small>پرداخت از کیف پول</small>
              <span>− {toman(walletUse)}</span>
            </div>
          ) : null}
          <div className="summaryTotal">
            <small>مبلغ تقریبی پرداخت</small>
            <strong>{toman(payable)}</strong>
          </div>
          {promotion?.applied?.length ? (
            <p className="couponHint success">
              تخفیف در مبلغ نهایی لحاظ شده است.
            </p>
          ) : null}
          <button
            className="primary checkoutSubmit"
            disabled={checkoutPreview || busy || optionsBusy || !shippingId}
          >
            {checkoutPreview ? "ثبت آزمایشی غیرفعال است" : busy ? "در حال ثبت سفارش…" : "ثبت نهایی سفارش"}
          </button>
          <p>با ثبت سفارش، قوانین خرید و مرجوعی برتر دیجیتال را می‌پذیرید.</p>
          <div className="checkoutTrust">
            <span>
              <Icon name="shield" />
              پرداخت امن
            </span>
            <span>
              <Icon name="check" />
              ضمانت اصالت
            </span>
            <span>
              <Icon name="return" />
              پشتیبانی مرجوعی
            </span>
          </div>
        </aside>
      </form>
    </div>
  );
}
