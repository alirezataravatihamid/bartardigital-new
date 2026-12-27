"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { api, logout as logoutApi } from "@/lib/api";
import { CommandSearch } from "./CommandSearch";
import { enableWebPush } from "@/lib/push";

type NotificationRow = {
  id: string;
  data: {
    topic?: string;
    title?: string;
    body?: string;
    action_url?: string | null;
    severity?: string;
  };
  read_at?: string | null;
  created_at: string;
};

const routeTitles: Array<[string, string]> = [
  ["/seller/products", "کالاهای من"],
  ["/seller/offers", "قیمت و پیشنهاد فروش"],
  ["/seller/orders", "سفارش‌های من"],
  ["/seller/inventory", "موجودی و انبار"],
  ["/seller/finance", "گزارش مالی"],
  ["/seller/shipments", "ارسال‌ها"],
  ["/seller/returns", "مرجوعی‌ها"],
  ["/products/new", "افزودن محصول"],
  ["/products/bulk-editor", "ویرایش گروهی محصولات"],
  ["/products", "مدیریت محصولات"],
  ["/orders", "سفارش‌ها"],
  ["/customers", "مشتریان"],
  ["/sellers", "فروشندگان"],
  ["/catalog", "دسته‌بندی و برند"],
  ["/content/posts", "نوشته‌های بلاگ"],
  ["/content/media", "رسانه"],
  ["/seo", "مرکز سئو"],
  ["/reports", "گزارش‌ها"],
  ["/accounting", "حسابداری"],
  ["/notifications", "اعلان‌ها"],
  ["/settings", "تنظیمات"],
  ["/security", "دسترسی‌ها"],
  ["/", "نمای کلی کسب‌وکار"],
];

function pageTitle(pathname: string) {
  return (
    routeTitles.find(([path]) =>
      path === "/" ? pathname === "/" : pathname.startsWith(path),
    )?.[1] ?? "برتر دیجیتال"
  );
}

export function PanelTopbar({
  sellerMode,
  onMenuClick,
}: {
  sellerMode: boolean;
  onMenuClick?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const popoverRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState("");

  const title = useMemo(() => pageTitle(pathname), [pathname]);

  async function logout() {
    await logoutApi().catch(() => undefined);
    localStorage.removeItem("bd_token");
    sessionStorage.removeItem("bd_token");
    router.replace("/login");
  }

  function loadNotifications() {
    return Promise.all([
      api<{ count: number }>("/notifications/unread-count"),
      api<{ data: NotificationRow[] }>("/notifications"),
    ])
      .then(([counter, list]) => {
        setCount(counter.count);
        setRows(list.data.slice(0, 8));
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadNotifications();
    }, 60_000);

    const closeOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      )
        setOpen(false);
    };
    const refresh = () => void loadNotifications();

    document.addEventListener("mousedown", closeOutside);
    window.addEventListener("bd-notification-received", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("mousedown", closeOutside);
      window.removeEventListener("bd-notification-received", refresh);
    };
  }, []);

  async function openNotification(row: NotificationRow) {
    if (!row.read_at) {
      await api(`/notifications/${row.id}/read`, { method: "PATCH" }).catch(
        () => undefined,
      );
      setCount((value) => Math.max(0, value - 1));
      setRows((current) =>
        current.map((item) =>
          item.id === row.id
            ? { ...item, read_at: new Date().toISOString() }
            : item,
        ),
      );
    }
    setOpen(false);
    if (row.data.action_url) router.push(row.data.action_url);
  }

  async function enablePush() {
    setPushBusy(true);
    setPushMessage("");
    try {
      const appName = sellerMode ? "seller" : "admin";
      await enableWebPush(appName, (token) =>
        api("/devices", {
          method: "POST",
          body: JSON.stringify({
            platform: "web",
            app_name: appName,
            token,
            device_name: navigator.userAgent.slice(0, 140),
          }),
        }),
      );
      setPushMessage("اعلان مرورگر برای این دستگاه فعال شد.");
    } catch (error) {
      setPushMessage(
        error instanceof Error
          ? error.message
          : "فعال‌سازی اعلان مرورگر انجام نشد.",
      );
    } finally {
      setPushBusy(false);
    }
  }

  return (
    <header className="topbar">
      <button
        className="mobileMenuButton"
        type="button"
        aria-label="باز کردن منو"
        onClick={onMenuClick}
      >
        <Icon name="menu" />
      </button>

      <div className="topbarTitle">
        <span className="eyebrow">
          {sellerMode ? "پنل فروشنده" : "مدیریت فروشگاه"}
        </span>
        <strong>{title}</strong>
      </div>

      <div className="topbarActions">
        <CommandSearch sellerMode={sellerMode} />

        <div className="panelNotificationCenter" ref={popoverRef}>
          <button
            className="iconButton notificationButton"
            type="button"
            aria-label="اعلان‌ها"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="bell" />
            {count > 0 ? (
              <i>{Math.min(count, 99).toLocaleString("fa-IR")}</i>
            ) : null}
          </button>

          {open ? (
            <div className="panelNotificationPopover">
              <header>
                <div>
                  <b>اعلان‌ها</b>
                  <small>{count.toLocaleString("fa-IR")} خوانده‌نشده</small>
                </div>
                <button
                  type="button"
                  onClick={() => void enablePush()}
                  disabled={pushBusy}
                >
                  <Icon name="bell" />
                  {pushBusy ? "در حال فعال‌سازی" : "اعلان مرورگر"}
                </button>
              </header>

              {pushMessage ? (
                <p className="notificationPushMessage">{pushMessage}</p>
              ) : null}

              <div className="panelNotificationRows">
                {rows.map((row) => (
                  <button
                    type="button"
                    key={row.id}
                    className={row.read_at ? "" : "unread"}
                    onClick={() => void openNotification(row)}
                  >
                    <span
                      className={`eventDot ${row.data.severity || "info"}`}
                    />
                    <span>
                      <b>{row.data.title || "رویداد جدید"}</b>
                      <small>{row.data.body || ""}</small>
                      <em>
                        {new Date(row.created_at).toLocaleString("fa-IR")}
                      </em>
                    </span>
                    <Icon name="chevron" />
                  </button>
                ))}
                {!rows.length ? (
                  <p className="notificationEmpty">اعلان جدیدی وجود ندارد.</p>
                ) : null}
              </div>

              <footer>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push("/notifications");
                  }}
                >
                  مشاهده همه اعلان‌ها
                </button>
              </footer>
            </div>
          ) : null}
        </div>

        <button
          className="profileChip"
          type="button"
          onClick={() => void logout()}
          aria-label="خروج از حساب"
        >
          
          <span>
            <b>خروج</b>
          </span>
          <Icon name="logout" />
        </button>
      </div>
    </header>
  );
}
