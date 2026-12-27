"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api, StorefrontValidationError } from "@/lib/api";
import { toman } from "@/lib/format";
import { getStoredLocation, storeLocation } from "@/lib/location";
import { iranProvinces, provinceCities } from "@/data/iranLocations";
import type { Product } from "@/types/api";
import { ProductCard } from "@/components/ProductCard";
import { Logo } from "@/components/Logo";
import { AccountNotifications } from "@/components/AccountNotifications";
import { Icon, type IconName } from "@/components/Icon";

interface User {
  id: string;
  name: string;
  email: string;
  mobile?: string | null;
}
interface Order {
  id: string;
  number: string;
  status: string;
  payment_status: string;
  grand_total: number;
  created_at: string;
  items?: Array<{
    id: string;
    product_name?: string;
    variant_name?: string | null;
    quantity?: number;
    line_total?: number;
    seller_id?: string | null;
    seller?: {
      id: string;
      name: string;
      logo_path?: string | null;
      rating_average?: number;
      satisfaction_rate?: number;
      performance_badge?: string | null;
    } | null;
  }>;
}
interface Address {
  id: string;
  title: string;
  recipient_name: string;
  mobile: string;
  province: string;
  city: string;
  address: string;
  postal_code?: string | null;
  national_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_default: boolean;
}
interface ReturnRequest {
  id: string;
  order_item_id: string;
  reason: string;
  description?: string | null;
  status: string;
  seller_note?: string | null;
  created_at: string;
  order?: { number: string };
  order_item?: {
    product_name: string;
    variant_name?: string | null;
    quantity: number;
    line_total: number;
  };
  seller?: { name: string };
}
type Wallet = {
  account: { balance: number; blocked_balance: number; status: string };
  transactions: {
    data: Array<{
      id: string;
      direction: "credit" | "debit";
      type: string;
      amount: number;
      balance_after: number;
      description?: string | null;
      reference?: string | null;
      created_at: string;
    }>;
  };
};
type AccountSection =
  | "dashboard"
  | "profile"
  | "notifications"
  | "wallet"
  | "orders"
  | "returns"
  | "addresses"
  | "wishlist"
  | "password";

const orderLabels: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  processing: "در حال پردازش",
  shipped: "ارسال‌شده",
  completed: "تحویل‌شده",
  cancelled: "لغوشده",
};
const returnLabels: Record<string, string> = {
  requested: "ثبت‌شده",
  approved: "بررسی‌شده توسط فروشنده",
  rejected: "ردشده",
  received: "دریافت توسط فروشنده",
  refunded: "وجه بازگردانده شد",
};
const blankAddress = {
  title: "آدرس من",
  recipient_name: "",
  mobile: "",
  province: "",
  city: "",
  address: "",
  postal_code: "",
  national_id: "",
  latitude: null as number | null,
  longitude: null as number | null,
  is_default: true,
};
const sections = new Set<AccountSection>([
  "dashboard",
  "profile",
  "notifications",
  "wallet",
  "orders",
  "returns",
  "addresses",
  "wishlist",
  "password",
]);
const nav: Array<{ key: AccountSection; label: string; icon: IconName }> = [
  { key: "dashboard", label: "پیشخوان", icon: "home" },
  { key: "orders", label: "سفارش‌ها", icon: "orders" },
  { key: "wallet", label: "کیف پول", icon: "wallet" },
  { key: "notifications", label: "اعلان‌ها", icon: "bell" },
  { key: "wishlist", label: "علاقه‌مندی‌ها", icon: "heart" },
  { key: "addresses", label: "آدرس‌ها", icon: "location" },
  { key: "returns", label: "مرجوعی‌ها", icon: "return" },
  { key: "profile", label: "اطلاعات حساب", icon: "user" },
  { key: "password", label: "امنیت حساب", icon: "shield" },
];

function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="accountSectionHead">
      <div>
        {eyebrow ? <small>{eyebrow}</small> : null}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </header>
  );
}
function SectionLoading() {
  return (
    <div className="accountSectionLoading" aria-label="در حال دریافت اطلاعات">
      <span />
      <span />
      <span />
    </div>
  );
}

export default function Account() {
  const pathname = usePathname();
  const rawSection = (pathname.split("/").filter(Boolean)[1] ||
    "dashboard") as AccountSection;
  const section: AccountSection = sections.has(rawSection)
    ? rawSection
    : "dashboard";
  const loaded = useRef(new Set<string>());
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [returnReason, setReturnReason] = useState<Record<string, string>>({});
  const [returning, setReturning] = useState("");
  const [otpMode, setOtpMode] = useState(true);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [profile, setProfile] = useState({ name: "", email: "", mobile: "" });
  const [addressForm, setAddressForm] = useState(blankAddress);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [sellerReview, setSellerReview] = useState<Record<string, number>>({});
  const [reviewing, setReviewing] = useState("");
  const [error, setError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [accountBooting, setAccountBooting] = useState(true);
  const [completedSection, setCompletedSection] = useState("");
  const sectionBusy = !!user && completedSection !== `${user.id}:${section}`;
  const pendingPieces = useRef(new Map<string, Promise<void>>());
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoMessage, setGeoMessage] = useState("");

  const loadPiece = useCallback(
    <T,>(
      key: string,
      request: () => Promise<{ data: T }>,
      commit: (data: T) => void,
    ) => {
      const token = window.localStorage.getItem("bd_customer_token");
      if (!token || loaded.current.has(key)) return Promise.resolve();
      const requestKey = `${token}:${key}`;
      const existing = pendingPieces.current.get(requestKey);
      if (existing) return existing;
      const promise = request()
        .then((payload) => {
          if (window.localStorage.getItem("bd_customer_token") !== token)
            return;
          commit(payload.data);
          loaded.current.add(key);
        })
        .catch((reason: unknown) => {
          if (window.localStorage.getItem("bd_customer_token") === token)
            setError(
              reason instanceof Error
                ? reason.message
                : "دریافت اطلاعات حساب انجام نشد.",
            );
        })
        .finally(() => pendingPieces.current.delete(requestKey));
      pendingPieces.current.set(requestKey, promise);
      return promise;
    },
    [],
  );

  const userId = user?.id;
  const loadSectionData = useCallback(
    (target: AccountSection) => {
      if (!userId) return Promise.resolve();
      const token = window.localStorage.getItem("bd_customer_token");
      const requests: Promise<void>[] = [];
      if (target === "dashboard" || target === "orders")
        requests.push(loadPiece("orders", api.accountOrders, setOrders));
      if (target === "dashboard" || target === "wallet")
        requests.push(loadPiece("wallet", api.accountWallet, setWallet));
      if (target === "orders" || target === "returns")
        requests.push(
          loadPiece("returns", api.accountReturnRequests, setReturns),
        );
      if (target === "addresses")
        requests.push(loadPiece("addresses", api.addresses, setAddresses));
      if (target === "wishlist")
        requests.push(loadPiece("wishlist", api.wishlist, setWishlist));
      return Promise.all(requests).then(() => {
        if (token === window.localStorage.getItem("bd_customer_token"))
          setCompletedSection(`${userId}:${target}`);
      });
    },
    [loadPiece, userId],
  );

  const loadAccount = useCallback(() => {
    const token = window.localStorage.getItem("bd_customer_token");
    const request = token ? api.me() : Promise.resolve(null);
    return request
      .then((me) => {
        if (token !== window.localStorage.getItem("bd_customer_token") || !me)
          return false;
        setUser(me.data);
        setProfile({
          name: me.data.name,
          email: me.data.email,
          mobile: me.data.mobile || "",
        });
        const remembered = getStoredLocation();
        setAddressForm((current) => ({
          ...current,
          recipient_name: current.recipient_name || me.data.name,
          mobile: current.mobile || me.data.mobile || "",
          province: current.province || remembered?.province || "",
          city: current.city || remembered?.city || "",
        }));
        return true;
      })
      .catch((reason: unknown) => {
        if (token !== window.localStorage.getItem("bd_customer_token"))
          return false;
        if (
          reason instanceof StorefrontValidationError &&
          reason.status === 401
        ) {
          window.localStorage.removeItem("bd_customer_token");
          window.dispatchEvent(new CustomEvent("bd-customer-auth"));
          loaded.current.clear();
          setUser(null);
        }
        setError(
          reason instanceof Error
            ? reason.message
            : "دریافت حساب کاربری انجام نشد.",
        );
        return false;
      })
      .finally(() => setAccountBooting(false));
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);
  useEffect(() => {
    void loadSectionData(section);
  }, [section, loadSectionData]);

  const stats = useMemo(
    () => ({
      active: orders.filter((o) =>
        ["pending_payment", "processing", "shipped"].includes(o.status),
      ).length,
      delivered: orders.filter((o) => o.status === "completed").length,
      spent: orders
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + Number(o.grand_total || 0), 0),
    }),
    [orders],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setAuthBusy(true);
    try {
      if (otpMode && !otpSent) {
        const payload = await api.requestCustomerOtp(identifier);
        setOtpSent(true);
        setMessage(payload.message || "کد ورود ارسال شد.");
        return;
      }
      const payload = otpMode
        ? await api.verifyCustomerOtp(identifier, code)
        : await api.loginCustomer(identifier, password);
      window.localStorage.setItem("bd_customer_token", payload.token);
      window.dispatchEvent(new CustomEvent("bd-customer-auth"));
      setMessage("ورود با موفقیت انجام شد.");
      setOtpSent(false);
      loaded.current.clear();
      setAccountBooting(true);
      await loadAccount();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ورود انجام نشد.");
    } finally {
      setAuthBusy(false);
    }
  }
  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api.updateProfile({
        ...profile,
        mobile: profile.mobile || null,
      });
      setUser(result.data);
      setMessage(result.message);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "بروزرسانی حساب انجام نشد.",
      );
    }
  }
  function addressMap(latitude?: number | null, longitude?: number | null) {
    if (latitude == null || longitude == null) return "";
    const pad = 0.008;
    const bbox = `${longitude - pad},${latitude - pad},${longitude + pad},${latitude + pad}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${latitude},${longitude}`)}`;
  }
  function detectLocation() {
    setGeoMessage("");
    if (!("geolocation" in navigator)) {
      setGeoMessage("مرورگر شما دسترسی GPS را پشتیبانی نمی‌کند.");
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(7));
        const longitude = Number(position.coords.longitude.toFixed(7));
        setAddressForm((current) => ({ ...current, latitude, longitude }));
        setGeoMessage(
          "موقعیت روی نقشه ثبت شد. برای ارسال، استان و شهر را هم بررسی کنید.",
        );
        setGeoBusy(false);
      },
      () => {
        setGeoMessage(
          "دسترسی موقعیت داده نشد. Location مرورگر را فعال و دوباره تلاش کنید.",
        );
        setGeoBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  async function saveAddress(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.addAddress({
        ...addressForm,
        postal_code: addressForm.postal_code || null,
        national_id: addressForm.national_id || null,
      });
      if (addressForm.is_default && addressForm.province && addressForm.city)
        storeLocation({
          province: addressForm.province,
          city: addressForm.city,
        });
      setMessage("آدرس با موفقیت ذخیره شد.");
      setAddressForm({
        ...blankAddress,
        recipient_name: user?.name || "",
        mobile: user?.mobile || "",
      });
      const payload = await api.addresses();
      setAddresses(payload.data);
      loaded.current.add("addresses");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ذخیره آدرس انجام نشد.",
      );
    }
  }
  async function removeAddress(id: string) {
    try {
      await api.deleteAddress(id);
      setAddresses((current) => current.filter((item) => item.id !== id));
      setMessage("آدرس حذف شد.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "حذف آدرس انجام نشد.",
      );
    }
  }
  async function removeWishlist(productId: string) {
    try {
      await api.toggleWishlist(productId);
      setWishlist((current) => current.filter((item) => item.id !== productId));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "تغییر علاقه‌مندی انجام نشد.",
      );
    }
  }
  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api.setPassword(newPassword, confirmPassword);
      setMessage(result.message);
      setNewPassword("");
      setConfirmPassword("");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "تنظیم رمز انجام نشد.",
      );
    }
  }
  async function requestReturn(orderItemId: string) {
    const reason = (returnReason[orderItemId] || "").trim();
    if (!reason) {
      setError("دلیل مرجوعی را وارد کنید.");
      return;
    }
    setReturning(orderItemId);
    setError("");
    try {
      const result = await api.createReturnRequest(orderItemId, { reason });
      setMessage(result.message);
      const payload = await api.accountReturnRequests();
      setReturns(payload.data);
      loaded.current.add("returns");
      setReturnReason((current) => ({ ...current, [orderItemId]: "" }));
    } catch (reasonError) {
      setError(
        reasonError instanceof Error
          ? reasonError.message
          : "ثبت درخواست مرجوعی انجام نشد.",
      );
    } finally {
      setReturning("");
    }
  }
  async function submitSellerReview(orderId: string, sellerId: string) {
    const key = `${orderId}:${sellerId}`;
    const rating = sellerReview[key] || 5;
    setReviewing(key);
    setError("");
    try {
      const result = await api.reviewSeller(orderId, {
        seller_id: sellerId,
        rating,
        delivery_rating: rating,
        packaging_rating: rating,
      });
      setMessage(result.message);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "ثبت ارزیابی فروشنده انجام نشد.",
      );
    } finally {
      setReviewing("");
    }
  }
  async function logout() {
    try {
      await api.logout();
    } catch {}
    window.localStorage.removeItem("bd_customer_token");
    window.dispatchEvent(new CustomEvent("bd-customer-auth"));
    loaded.current.clear();
    setUser(null);
    setOrders([]);
    setAddresses([]);
    setWishlist([]);
    setWallet(null);
    setReturns([]);
  }

  if (accountBooting)
    return (
      <div className="container page">
        <div
          className="accountBootSkeleton"
          aria-label="در حال آماده‌سازی حساب"
        >
          <i />
          <i />
          <div>
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    );

  if (user)
    return (
      <div className="accountV6Page">
        <div className="container accountV6Shell">
          <aside className="accountV6Sidebar">
            <div className="accountV6Identity">
              <div className="accountV6Avatar">
                {user.name.trim().slice(0, 1) || "ک"}
              </div>
              <div>
                <b>{user.name}</b>
                <small dir="ltr">{user.mobile || user.email}</small>
              </div>
            </div>
            <nav>
              {nav.map((item) => (
                <Link
                  key={item.key}
                  href={
                    item.key === "dashboard"
                      ? "/account"
                      : `/account/${item.key}`
                  }
                  className={section === item.key ? "active" : ""}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  <Icon name="arrow" className="accountNavArrow" />
                </Link>
              ))}
            </nav>
            <button className="accountLogout" type="button" onClick={logout}>
              <Icon name="external" />
              <span>خروج از حساب</span>
            </button>
          </aside>
          <main className="accountV6Main">
            {message ? (
              <div className="accountMessage accountFlash">{message}</div>
            ) : null}
            {error ? (
              <div className="accountError accountFlash">{error}</div>
            ) : null}
            {sectionBusy ? <SectionLoading /> : null}

            {section === "dashboard" ? (
              <>
                <section className="accountDashboardHero">
                  <div>
                    <small>حساب برتر دیجیتال</small>
                    <h1>سلام {user.name.split(" ")[0]}</h1>
                    <p>
                      سفارش‌ها، اعتبار و خدمات پس از فروش را یک‌جا و بدون شلوغی
                      مدیریت کن.
                    </p>
                  </div>
                  <Link href="/account/orders">
                    <Icon name="orders" />
                    پیگیری سفارش‌ها
                  </Link>
                </section>
                <div className="accountKpiGrid">
                  <article>
                    <span>
                      <Icon name="box" />
                    </span>
                    <div>
                      <small>سفارش‌های در جریان</small>
                      <b>{stats.active.toLocaleString("fa-IR")}</b>
                    </div>
                  </article>
                  <article>
                    <span>
                      <Icon name="check" />
                    </span>
                    <div>
                      <small>تحویل‌شده</small>
                      <b>{stats.delivered.toLocaleString("fa-IR")}</b>
                    </div>
                  </article>
                  <article>
                    <span>
                      <Icon name="wallet" />
                    </span>
                    <div>
                      <small>موجودی کیف پول</small>
                      <b>{wallet ? toman(wallet.account.balance) : "—"}</b>
                    </div>
                  </article>
                  <article>
                    <span>
                      <Icon name="shield" />
                    </span>
                    <div>
                      <small>ارزش خرید ثبت‌شده</small>
                      <b>{stats.spent ? toman(stats.spent) : "—"}</b>
                    </div>
                  </article>
                </div>
                <div className="accountDashboardColumns">
                  <section className="accountV6Panel">
                    <div className="accountPanelTitle">
                      <div>
                        <small>آخرین فعالیت</small>
                        <h2>سفارش‌های اخیر</h2>
                      </div>
                      <Link href="/account/orders">
                        مشاهده همه <Icon name="arrow" />
                      </Link>
                    </div>
                    {orders.length ? (
                      <div className="accountRecentOrders">
                        {orders.slice(0, 4).map((order) => (
                          <Link href="/account/orders" key={order.id}>
                            <span className={`orderStateIcon ${order.status}`}>
                              <Icon
                                name={
                                  order.status === "completed"
                                    ? "check"
                                    : order.status === "shipped"
                                      ? "truck"
                                      : "box"
                                }
                              />
                            </span>
                            <div>
                              <b>سفارش {order.number}</b>
                              <small>
                                {new Date(order.created_at).toLocaleDateString(
                                  "fa-IR",
                                )}{" "}
                                · {orderLabels[order.status] || order.status}
                              </small>
                            </div>
                            <strong>{toman(order.grand_total)}</strong>
                            <Icon name="arrow" />
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="accountEmptyV6">
                        <Icon name="orders" />
                        <b>هنوز سفارشی نداری</b>
                        <p>
                          اولین خریدت را از بین هزاران کالای دیجیتال شروع کن.
                        </p>
                        <Link href="/products">شروع خرید</Link>
                      </div>
                    )}
                  </section>
                  <section className="accountV6Panel accountQuickPanel">
                    <div className="accountPanelTitle">
                      <div>
                        <small>دسترسی سریع</small>
                        <h2>کارهای پرکاربرد</h2>
                      </div>
                    </div>
                    <div className="accountQuickGrid">
                      <Link href="/account/notifications">
                        <Icon name="bell" />
                        <b>اعلان‌ها</b>
                        <small>وضعیت سفارش و پیام‌ها</small>
                      </Link>
                      <Link href="/account/addresses">
                        <Icon name="location" />
                        <b>آدرس‌ها</b>
                        <small>مدیریت محل تحویل</small>
                      </Link>
                      <Link href="/account/wishlist">
                        <Icon name="heart" />
                        <b>علاقه‌مندی‌ها</b>
                        <small>کالاهای ذخیره‌شده</small>
                      </Link>
                      <Link href="/account/returns">
                        <Icon name="return" />
                        <b>مرجوعی</b>
                        <small>پیگیری خدمات پس از فروش</small>
                      </Link>
                    </div>
                  </section>
                </div>
              </>
            ) : null}

            {section === "profile" ? (
              <section className="accountV6Panel">
                <SectionHeader
                  eyebrow="هویت حساب"
                  title="اطلاعات شخصی"
                  description="اطلاعات اصلی حساب برای خرید، فاکتور و ارتباط با پشتیبانی استفاده می‌شود."
                />
                <form className="accountV6Form" onSubmit={saveProfile}>
                  <label>
                    نام و نام خانوادگی
                    <input
                      value={profile.name}
                      onChange={(e) =>
                        setProfile({ ...profile, name: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    ایمیل
                    <input
                      dir="ltr"
                      type="email"
                      value={profile.email}
                      onChange={(e) =>
                        setProfile({ ...profile, email: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    شماره موبایل
                    <input
                      dir="ltr"
                      value={profile.mobile}
                      onChange={(e) =>
                        setProfile({ ...profile, mobile: e.target.value })
                      }
                    />
                  </label>
                  <div className="accountFormAction">
                    <button className="primary" type="submit">
                      ذخیره تغییرات
                    </button>
                  </div>
                </form>
              </section>
            ) : null}

            {section === "notifications" ? <AccountNotifications /> : null}

            {section === "wallet" ? (
              <section className="accountV6Panel bartarWallet">
                <SectionHeader title="کیف پول" description="اعتبار حساب و گردش‌های کیف پول" />
                {wallet ? (
                  <>
                    <div className="bartarWalletBalance">
                      <div>
                        <span>موجودی قابل استفاده</span>
                        <strong>{toman(wallet.account.balance)}</strong>
                      </div>
                      <Icon name="wallet" />
                    </div>
                    <div className="walletV6Stats">
                      <div>
                        <span>
                          <Icon name="shield" />
                        </span>
                        <small>مبلغ مسدود</small>
                        <b>{toman(wallet.account.blocked_balance)}</b>
                      </div>
                      <div>
                        <span>
                          <Icon name="check" />
                        </span>
                        <small>وضعیت</small>
                        <b>
                          {wallet.account.status === "active"
                            ? "فعال"
                            : "محدود"}
                        </b>
                      </div>
                    </div>
                    {wallet.transactions.data.length ? (
                      <div className="walletV6History">
                        {wallet.transactions.data.slice(0, 30).map((row) => (
                          <article key={row.id}>
                            <span
                              className={`walletDirection ${row.direction}`}
                            >
                              {row.direction === "credit" ? (
                                <Icon name="plus" />
                              ) : (
                                <Icon name="minus" />
                              )}
                            </span>
                            <div>
                              <b>
                                {row.description ||
                                  (row.direction === "credit"
                                    ? "واریز به کیف پول"
                                    : "برداشت از کیف پول")}
                              </b>
                              <small>
                                {new Date(row.created_at).toLocaleString(
                                  "fa-IR",
                                )}
                                {row.reference ? ` · ${row.reference}` : ""}
                              </small>
                            </div>
                            <strong>
                              {row.direction === "credit" ? "+ " : "− "}
                              {toman(row.amount)}
                            </strong>
                            <em>مانده {toman(row.balance_after)}</em>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="accountEmptyV6">
                        <Icon name="wallet" />
                        <b>گردشی ثبت نشده</b>
                        <p>
                          واریز و برداشت‌های کیف پول در این بخش نمایش داده
                          می‌شوند.
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="accountEmptyV6">
                    <Icon name="refresh" />
                    <b>کیف پول دریافت نشد</b>
                    <p>صفحه را دوباره باز کن تا اطلاعات دریافت شود.</p>
                  </div>
                )}
              </section>
            ) : null}

            {section === "orders" ? (
              <section className="accountV6Panel">
                <SectionHeader
                  eyebrow="خریدهای من"
                  title="سفارش‌ها"
                  description="از ثبت سفارش تا تحویل، وضعیت هر خرید و فروشنده را اینجا دنبال کن."
                />
                {orders.length ? (
                  <div className="accountOrdersV6">
                    {orders.map((item) => {
                      const sellerMap = new Map<
                        string,
                        NonNullable<
                          NonNullable<Order["items"]>[number]["seller"]
                        >
                      >();
                      (item.items || []).forEach((row) => {
                        if (row.seller?.id)
                          sellerMap.set(row.seller.id, row.seller);
                      });
                      return (
                        <article key={item.id} className="accountOrderV6">
                          <header>
                            <div>
                              <span
                                className={`orderStatusDot ${item.status}`}
                              />
                              <b>سفارش {item.number}</b>
                              <small>
                                {new Date(item.created_at).toLocaleDateString(
                                  "fa-IR",
                                )}
                              </small>
                            </div>
                            <span className={`orderStatusPill ${item.status}`}>
                              {orderLabels[item.status] || item.status}
                            </span>
                            <strong>{toman(item.grand_total)}</strong>
                          </header>
                          {item.items?.length ? (
                            <div className="orderItemMiniList">
                              {item.items.slice(0, 4).map((row) => (
                                <div key={row.id}>
                                  <Icon name="box" />
                                  <span>
                                    <b>{row.product_name || "کالای سفارش"}</b>
                                    <small>
                                      {row.variant_name || ""}
                                      {row.quantity
                                        ? ` · ${row.quantity.toLocaleString("fa-IR")} عدد`
                                        : ""}
                                    </small>
                                  </span>
                                  {row.line_total ? (
                                    <strong>{toman(row.line_total)}</strong>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          ) : null}
                          {[...sellerMap.values()].map((seller) => {
                            const key = `${item.id}:${seller.id}`;
                            return ["shipped", "completed"].includes(
                              item.status,
                            ) ? (
                              <div className="sellerReviewV6" key={seller.id}>
                                <div>
                                  <small>تجربه خرید از</small>
                                  <b>{seller.name}</b>
                                </div>
                                <div className="sellerStars">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      type="button"
                                      aria-label={`${star} ستاره`}
                                      key={star}
                                      className={
                                        star <= (sellerReview[key] || 5)
                                          ? "active"
                                          : ""
                                      }
                                      onClick={() =>
                                        setSellerReview((current) => ({
                                          ...current,
                                          [key]: star,
                                        }))
                                      }
                                    >
                                      <Icon name="star" />
                                    </button>
                                  ))}
                                </div>
                                <button
                                  className="secondary"
                                  type="button"
                                  disabled={reviewing === key}
                                  onClick={() =>
                                    submitSellerReview(item.id, seller.id)
                                  }
                                >
                                  {reviewing === key
                                    ? "در حال ثبت…"
                                    : "ثبت ارزیابی"}
                                </button>
                              </div>
                            ) : null;
                          })}
                          {["shipped", "completed"].includes(item.status) ? (
                            <div className="returnOrderV6">
                              {(item.items || [])
                                .filter((row) => row.seller_id)
                                .map((row) => {
                                  const hasActive = returns.some(
                                    (r) =>
                                      r.order_item_id === row.id &&
                                      !["rejected", "refunded"].includes(
                                        r.status,
                                      ),
                                  );
                                  return (
                                    <div key={row.id}>
                                      {hasActive ? (
                                        <span className="returnExists">
                                          <Icon name="return" /> مرجوعی ثبت شده
                                        </span>
                                      ) : (
                                        <>
                                          <input
                                            placeholder={`دلیل مرجوعی ${row.product_name || "کالا"}`}
                                            value={returnReason[row.id] || ""}
                                            onChange={(e) =>
                                              setReturnReason((current) => ({
                                                ...current,
                                                [row.id]: e.target.value,
                                              }))
                                            }
                                          />
                                          <button
                                            type="button"
                                            disabled={returning === row.id}
                                            onClick={() =>
                                              requestReturn(row.id)
                                            }
                                          >
                                            {returning === row.id
                                              ? "در حال ثبت…"
                                              : "درخواست مرجوعی"}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="accountEmptyV6">
                    <Icon name="orders" />
                    <b>سفارشی ثبت نشده</b>
                    <p>
                      بعد از اولین خرید، وضعیت سفارش‌ها از همین صفحه قابل پیگیری
                      است.
                    </p>
                    <Link href="/products">مشاهده محصولات</Link>
                  </div>
                )}
              </section>
            ) : null}

            {section === "returns" ? (
              <section className="accountV6Panel">
                <SectionHeader
                  eyebrow="خدمات پس از فروش"
                  title="مرجوعی‌ها"
                  description="وضعیت درخواست‌های بازگشت کالا و وجه را مرحله‌به‌مرحله مشاهده کن."
                />
                {returns.length ? (
                  <div className="returnsV6List">
                    {returns.map((row) => (
                      <article key={row.id}>
                        <header>
                          <span className={`returnStatus ${row.status}`}>
                            {returnLabels[row.status] || row.status}
                          </span>
                          <time>
                            {new Date(row.created_at).toLocaleDateString(
                              "fa-IR",
                            )}
                          </time>
                        </header>
                        <h3>{row.order_item?.product_name || "کالای سفارش"}</h3>
                        <p>{row.reason}</p>
                        <div>
                          <span>سفارش {row.order?.number || "—"}</span>
                          <span>{row.seller?.name || "فروشنده"}</span>
                          {row.order_item?.line_total ? (
                            <b>{toman(row.order_item.line_total)}</b>
                          ) : null}
                        </div>
                        {row.seller_note ? (
                          <blockquote>
                            <b>پاسخ فروشنده</b>
                            <span>{row.seller_note}</span>
                          </blockquote>
                        ) : null}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="accountEmptyV6">
                    <Icon name="return" />
                    <b>درخواست مرجوعی نداری</b>
                    <p>
                      در صورت نیاز، از داخل سفارش تحویل‌شده درخواست مرجوعی ثبت
                      کن.
                    </p>
                  </div>
                )}
              </section>
            ) : null}

            {section === "addresses" ? (
              <section className="accountV6Panel finalAddressPanel">
                <SectionHeader
                  eyebrow="ارسال سفارش"
                  title="آدرس‌ها و موقعیت تحویل"
                  description="آدرس را ثبت کنید و برای دقت بیشتر، موقعیت GPS را روی نقشه ذخیره کنید."
                />
                {addresses.length ? (
                  <div className="addressesV6List">
                    {addresses.map((address) => (
                      <article
                        key={address.id}
                        className={address.is_default ? "default" : ""}
                      >
                        <span className="addressPin">
                          <Icon name="location" />
                        </span>
                        <div>
                          <div>
                            <b>{address.title}</b>
                            {address.is_default ? <em>پیش‌فرض</em> : null}
                          </div>
                          <p>
                            {address.province}، {address.city}،{" "}
                            {address.address}
                          </p>
                          <small>
                            {address.recipient_name} · {address.mobile}
                            {address.postal_code
                              ? ` · کدپستی ${address.postal_code}`
                              : ""}
                          </small>
                          {address.latitude != null &&
                          address.longitude != null ? (
                            <a
                              className="savedAddressMapLink"
                              href={`https://www.openstreetmap.org/?mlat=${address.latitude}&mlon=${address.longitude}#map=17/${address.latitude}/${address.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Icon name="location" /> مشاهده روی نقشه
                            </a>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          aria-label="حذف آدرس"
                          onClick={() => removeAddress(address.id)}
                        >
                          <Icon name="trash" />
                        </button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="accountEmptyV6 compact">
                    <Icon name="location" />
                    <b>هنوز آدرسی ثبت نکرده‌ای</b>
                  </div>
                )}
                <div className="addressComposerV6 finalAddressComposer">
                  <div className="addressComposerHead">
                    <div>
                      <small>آدرس جدید</small>
                      <h2>محل تحویل را دقیق ثبت کن</h2>
                    </div>
                    <button
                      type="button"
                      className="gpsButton"
                      disabled={geoBusy}
                      onClick={detectLocation}
                    >
                      <Icon name="location" />
                      {geoBusy ? "در حال دریافت GPS…" : "دریافت موقعیت با GPS"}
                    </button>
                  </div>
                  {geoMessage ? (
                    <p className="geoMessage">{geoMessage}</p>
                  ) : null}
                  {addressForm.latitude != null &&
                  addressForm.longitude != null ? (
                    <div className="addressMapPreview">
                      <iframe
                        title="موقعیت انتخاب‌شده"
                        loading="lazy"
                        src={addressMap(
                          addressForm.latitude,
                          addressForm.longitude,
                        )}
                      />
                      <div>
                        <Icon name="pin" />
                        <span>موقعیت GPS ثبت شده</span>
                        <small dir="ltr">
                          {addressForm.latitude}, {addressForm.longitude}
                        </small>
                      </div>
                    </div>
                  ) : (
                    <div className="mapEmpty">
                      <Icon name="location" />
                      <span>
                        برای نمایش نقطه روی نقشه، دکمه دریافت موقعیت را بزن.
                      </span>
                    </div>
                  )}
                  <form className="accountV6Form" onSubmit={saveAddress}>
                    <label>
                      عنوان آدرس
                      <input
                        value={addressForm.title}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            title: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      نام تحویل‌گیرنده
                      <input
                        value={addressForm.recipient_name}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            recipient_name: e.target.value,
                          })
                        }
                        required
                      />
                    </label>
                    <label>
                      موبایل
                      <input
                        dir="ltr"
                        value={addressForm.mobile}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            mobile: e.target.value,
                          })
                        }
                        required
                      />
                    </label>
                    <label>
                      استان
                      <select
                        value={addressForm.province}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            province: e.target.value,
                            city: "",
                          })
                        }
                        required
                      >
                        <option value="">انتخاب استان</option>
                        {iranProvinces.map((item) => (
                          <option key={item.name} value={item.name}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      شهر
                      <select
                        value={addressForm.city}
                        disabled={!addressForm.province}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            city: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">انتخاب شهر</option>
                        {provinceCities(addressForm.province).map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      کد پستی
                      <input
                        dir="ltr"
                        inputMode="numeric"
                        value={addressForm.postal_code}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            postal_code: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="full">
                      نشانی کامل
                      <textarea
                        rows={3}
                        value={addressForm.address}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            address: e.target.value,
                          })
                        }
                        required
                      />
                    </label>
                    <label className="accountCheck">
                      <input
                        type="checkbox"
                        checked={addressForm.is_default}
                        onChange={(e) =>
                          setAddressForm({
                            ...addressForm,
                            is_default: e.target.checked,
                          })
                        }
                      />
                      <span>این آدرس پیش‌فرض من باشد</span>
                    </label>
                    <div className="accountFormAction">
                      <button className="primary" type="submit">
                        ذخیره آدرس و موقعیت
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            ) : null}

            {section === "wishlist" ? (
              <section className="accountV6Panel">
                <SectionHeader
                  eyebrow="لیست شخصی"
                  title="علاقه‌مندی‌ها"
                  description="کالاهایی که برای بررسی یا خرید بعدی ذخیره کرده‌ای."
                />
                {wishlist.length ? (
                  <div className="wishlistV6Grid">
                    {wishlist.map((product) => (
                      <div key={product.id}>
                        <ProductCard product={product} />
                        <button
                          type="button"
                          onClick={() => removeWishlist(product.id)}
                        >
                          <Icon name="trash" />
                          حذف از علاقه‌مندی
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="accountEmptyV6">
                    <Icon name="heart" />
                    <b>لیست علاقه‌مندی خالی است</b>
                    <p>روی آیکن قلب کنار هر محصول بزن تا اینجا ذخیره شود.</p>
                    <Link href="/products">پیدا کردن محصول</Link>
                  </div>
                )}
              </section>
            ) : null}

            {section === "password" ? (
              <section className="accountV6Panel">
                <SectionHeader
                  eyebrow="امنیت"
                  title="رمز عبور"
                  description="در کنار ورود یک‌بارمصرف، یک رمز قوی برای ورود سریع‌تر تنظیم کن."
                />
                <div className="securityV6">
                  <div>
                    <Icon name="shield" />
                    <b>پیشنهاد امنیتی</b>
                    <p>
                      رمز حداقل ۸ کاراکتری و متفاوت از رمز ایمیل یا شبکه‌های
                      اجتماعی انتخاب کن.
                    </p>
                  </div>
                  <form
                    className="accountV6Form single"
                    onSubmit={savePassword}
                  >
                    <label>
                      رمز جدید
                      <input
                        type="password"
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      تکرار رمز جدید
                      <input
                        type="password"
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </label>
                    <div className="accountFormAction">
                      <button className="primary" type="submit">
                        ذخیره رمز جدید
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            ) : null}
          </main>
        </div>
      </div>
    );

  return (
    <div className="dkAuthPage accountAuthV6">
      <section className="dkAuthCard">
        <div className="dkAuthLogo">
          <Logo />
        </div>
        <div className="authV6Intro">
          <small>حساب برتر دیجیتال</small>
          <h1>ورود یا ثبت‌نام</h1>
          <p>برای پیگیری خریدها، کیف پول و اعلان‌های سفارشت وارد شو.</p>
        </div>
        <div className="accountTabs dkAuthTabs">
          <button
            type="button"
            className={otpMode ? "active" : ""}
            onClick={() => {
              setOtpMode(true);
              setOtpSent(false);
            }}
          >
            کد یک‌بارمصرف
          </button>
          <button
            type="button"
            className={!otpMode ? "active" : ""}
            onClick={() => {
              setOtpMode(false);
              setOtpSent(false);
            }}
          >
            رمز عبور
          </button>
        </div>
        <form onSubmit={submit}>
          {!otpSent ? (
            <label>
              <span>شماره موبایل یا ایمیل</span>
              <input
                dir="ltr"
                inputMode="email"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoFocus
                required
              />
            </label>
          ) : null}
          {!otpMode ? (
            <label>
              <span>رمز عبور</span>
              <input
                dir="ltr"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
          ) : otpSent ? (
            <label>
              <span>کد ورود</span>
              <input
                className="dkOtpInput"
                dir="ltr"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
                autoFocus
                required
              />
            </label>
          ) : null}
          {message ? <div className="accountMessage">{message}</div> : null}
          {error ? <div className="accountError">{error}</div> : null}
          <button className="dkAuthSubmit" disabled={authBusy}>
            {authBusy ? (
              <>
                <span className="buttonSpinner" />
                در حال بررسی
              </>
            ) : otpMode && !otpSent ? (
              "ادامه"
            ) : (
              "ورود"
            )}
          </button>
          {otpMode && otpSent ? (
            <button
              className="dkAuthBack"
              type="button"
              onClick={() => {
                setOtpSent(false);
                setCode("");
              }}
            >
              ویرایش شماره / ایمیل
            </button>
          ) : null}
        </form>
        <div className="authV6Trust">
          <span>
            <Icon name="shield" />
            ورود امن
          </span>
          <span>
            <Icon name="bell" />
            پیگیری لحظه‌ای
          </span>
          <span>
            <Icon name="return" />
            خدمات پس از فروش
          </span>
        </div>
        <small className="dkAuthTerms">
          ورود شما به معنای پذیرش شرایط استفاده و حریم خصوصی برتر دیجیتال است.
        </small>
      </section>
    </div>
  );
}
