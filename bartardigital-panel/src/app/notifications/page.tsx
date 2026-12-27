"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api, type Paginated } from "@/lib/api";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";
import { Icon } from "@/components/Icon";
import { enableWebPush } from "@/lib/push";

type NotificationRow = {
  id: string;
  data: {
    topic?: string;
    title?: string;
    body?: string;
    action_url?: string | null;
    severity?: string;
    entity_type?: string | null;
    entity_id?: string | null;
  };
  read_at?: string | null;
  created_at: string;
};
interface CampaignRow {
  id: string;
  title: string;
  body: string;
  audience_type: string;
  channels: string[];
  status: string;
  scheduled_at?: string | null;
  sent_at?: string | null;
  statistics?: Record<string, number> | null;
  created_at: string;
}
const statusLabel: Record<string, string> = {
  draft: "پیش‌نویس",
  queued: "در صف",
  scheduled: "زمان‌بندی‌شده",
  sending: "در حال ارسال",
  sent: "ارسال‌شده",
  failed: "ناموفق",
};

export default function NotificationsPage() {
  const sellerMode = process.env.NEXT_PUBLIC_PANEL_MODE === "seller";
  const [inbox, setInbox] = useState<NotificationRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pushBusy, setPushBusy] = useState(false);
  const [campaignBusy, setCampaignBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    body: "",
    audience_type: "all",
    audience_role: "customer",
    channels: ["database", "push"] as string[],
    scheduled_at: "",
  });
  const load = () =>
    Promise.all([
      api<Paginated<NotificationRow>>("/notifications"),
      api<{ count: number }>("/notifications/unread-count"),
      sellerMode
        ? Promise.resolve(null)
        : api<Paginated<CampaignRow>>("/admin/notification-campaigns"),
    ])
      .then(([rows, unread, campaignRows]) => {
        setInbox(rows.data);
        setCount(unread.count);
        if (campaignRows) setCampaigns(campaignRows.data);
        setMessage("");
      })
      .catch((error: unknown) =>
        setMessage(
          error instanceof Error ? error.message : "دریافت اعلان‌ها انجام نشد.",
        ),
      )
      .finally(() => setLoading(false));
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    const received = () => void load();
    window.addEventListener("bd-notification-received", received);
    return () => {
      clearInterval(timer);
      window.removeEventListener("bd-notification-received", received);
    };
  }, []);
  const grouped = useMemo(
    () =>
      inbox.reduce<Record<string, NotificationRow[]>>((acc, row) => {
        const day = new Date(row.created_at).toLocaleDateString("fa-IR");
        (acc[day] ??= []).push(row);
        return acc;
      }, {}),
    [inbox],
  );
  async function read(row: NotificationRow) {
    if (!row.read_at) {
      await api(`/notifications/${row.id}/read`, { method: "PATCH" });
      setCount((v) => Math.max(0, v - 1));
      setInbox((v) =>
        v.map((item) =>
          item.id === row.id
            ? { ...item, read_at: new Date().toISOString() }
            : item,
        ),
      );
    }
    if (row.data.action_url) window.location.assign(row.data.action_url);
  }
  async function readAll() {
    await api("/notifications/read-all", { method: "POST" });
    setCount(0);
    setInbox((rows) =>
      rows.map((row) => ({
        ...row,
        read_at: row.read_at || new Date().toISOString(),
      })),
    );
  }
  async function enablePush() {
    setPushBusy(true);
    setMessage("");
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
      setMessage("Push Notification برای این مرورگر فعال شد.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "فعال‌سازی Push انجام نشد.",
      );
    } finally {
      setPushBusy(false);
    }
  }
  function channel(name: string) {
    setForm((current) => ({
      ...current,
      channels: current.channels.includes(name)
        ? current.channels.filter((item) => item !== name)
        : [...current.channels, name],
    }));
  }
  async function create(event: FormEvent) {
    event.preventDefault();
    setCampaignBusy(true);
    try {
      const scheduled = form.scheduled_at;
      const result = await api<{ data: CampaignRow }>(
        "/admin/notification-campaigns",
        {
          method: "POST",
          body: JSON.stringify({
            title: form.title,
            body: form.body,
            topic: "campaign.general",
            audience_type: form.audience_type,
            audience_filter:
              form.audience_type === "role" ? { role: form.audience_role } : {},
            channels: form.channels,
            data: { action_url: "/" },
            scheduled_at: scheduled || null,
          }),
        },
      );
      if (!scheduled)
        await api(`/admin/notification-campaigns/${result.data.id}/dispatch`, {
          method: "POST",
        });
      setForm({
        title: "",
        body: "",
        audience_type: "all",
        audience_role: "customer",
        channels: ["database", "push"],
        scheduled_at: "",
      });
      await load();
      setMessage(
        scheduled ? "کمپین زمان‌بندی شد." : "کمپین در صف ارسال قرار گرفت.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "ساخت کمپین انجام نشد.",
      );
    } finally {
      setCampaignBusy(false);
    }
  }
  async function dispatch(id: string) {
    try {
      await api(`/admin/notification-campaigns/${id}/dispatch`, {
        method: "POST",
      });
      await load();
      setMessage("کمپین در صف ارسال قرار گرفت.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ارسال انجام نشد.");
    }
  }
  const totalSent = campaigns.reduce(
    (sum, row) => sum + Number(row.statistics?.sent || 0),
    0,
  );
  return (
    <div className="page notificationHubV5">
      <div className="pageHead">
        <div>
          <small>فعالیت و اعلان‌ها</small>
          <h1>مرکز اعلان‌ها</h1>
          <p>
            رویدادهای واقعی فروشگاه، هشدارهای عملیاتی و Push کاربران را یکجا
            مدیریت کنید.
          </p>
        </div>
        <div className="pageActions">
          <button
            className="secondary"
            type="button"
            onClick={() => void readAll()}
            disabled={!count}
          >
            <Icon name="bell" /> خواندن همه
          </button>
          <button
            className="primary"
            type="button"
            onClick={() => void enablePush()}
            disabled={pushBusy}
          >
            <Icon name="bell" />
            {pushBusy ? "در حال فعال‌سازی…" : "فعال‌سازی Push این دستگاه"}
          </button>
        </div>
      </div>
      {message ? (
        <button
          className="inlineNotice"
          type="button"
          onClick={() => setMessage("")}
        >
          {message}
        </button>
      ) : null}
      <div className="notificationStats">
        <article>
          <small>خوانده‌نشده</small>
          <strong>{count.toLocaleString("fa-IR")}</strong>
          <span>نیازمند بررسی</span>
        </article>
        <article>
          <small>رویدادهای اخیر</small>
          <strong>{inbox.length.toLocaleString("fa-IR")}</strong>
          <span>آخرین ۳۰ رویداد</span>
        </article>
        {!sellerMode ? (
          <>
            <article>
              <small>کمپین‌ها</small>
              <strong>{campaigns.length.toLocaleString("fa-IR")}</strong>
              <span>پیام‌های گروهی</span>
            </article>
            <article>
              <small>ارسال ثبت‌شده</small>
              <strong>{totalSent.toLocaleString("fa-IR")}</strong>
              <span>Database / Push</span>
            </article>
          </>
        ) : null}
      </div>
      <section className="panel systemInbox">
        <div className="panelHead">
          <div>
            <small>رویدادهای سایت</small>
            <h2>اتفاقات سایت</h2>
            <p>
              ثبت سفارش، پرداخت، کاربر، دیدگاه، پرسش، مرجوعی، فروشنده و هشدارهای
              انبار.
            </p>
          </div>
          <button
            type="button"
            className="iconButton"
            onClick={() => void load()}
            aria-label="به‌روزرسانی"
          >
            <Icon name="refresh" />
          </button>
        </div>
        {loading ? (
          <div className="notificationSkeleton">
            {Array.from({ length: 6 }).map((_, i) => (
              <i key={i} />
            ))}
          </div>
        ) : (
          Object.entries(grouped).map(([day, rows]) => (
            <div className="eventDay" key={day}>
              <time>{day}</time>
              <div>
                {rows.map((row) => (
                  <button
                    type="button"
                    className={`systemEvent ${row.read_at ? "" : "unread"}`}
                    key={row.id}
                    onClick={() => void read(row)}
                  >
                    <span
                      className={`eventDot ${row.data.severity || "info"}`}
                    />
                    <span>
                      <b>{row.data.title || "رویداد جدید"}</b>
                      <small>{row.data.body || ""}</small>
                      <em>
                        {new Date(row.created_at).toLocaleTimeString("fa-IR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {row.data.topic ? ` · ${row.data.topic}` : ""}
                      </em>
                    </span>
                    <Icon name="chevron" />
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
        {!loading && !inbox.length ? (
          <div className="emptyState">هنوز رویدادی ثبت نشده است.</div>
        ) : null}
      </section>
      {!sellerMode ? (
        <>
          <div className="notificationCampaignGrid">
            <form className="panel campaignComposer" onSubmit={create}>
              <div className="panelHead">
                <div>
                  <small>ارسال اعلان</small>
                  <h2>کمپین جدید</h2>
                </div>
              </div>
              <label>
                عنوان
                <input
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  required
                />
              </label>
              <label>
                متن
                <textarea
                  rows={5}
                  value={form.body}
                  onChange={(event) =>
                    setForm({ ...form, body: event.target.value })
                  }
                  required
                />
              </label>
              <div className="formGrid">
                <label>
                  مخاطب
                  <select
                    value={form.audience_type}
                    onChange={(event) =>
                      setForm({ ...form, audience_type: event.target.value })
                    }
                  >
                    <option value="all">همه کاربران</option>
                    <option value="role">بر اساس نقش</option>
                  </select>
                </label>
                {form.audience_type === "role" ? (
                  <label>
                    نقش
                    <select
                      value={form.audience_role}
                      onChange={(event) =>
                        setForm({ ...form, audience_role: event.target.value })
                      }
                    >
                      <option value="customer">مشتریان</option>
                      <option value="seller-owner">فروشندگان</option>
                      <option value="author">نویسندگان</option>
                    </select>
                  </label>
                ) : null}
              </div>
              <label>
                زمان ارسال
                <PersianDateTimePicker
                  value={form.scheduled_at}
                  onChange={(value) =>
                    setForm({ ...form, scheduled_at: value })
                  }
                />
              </label>
              <div className="channelChecks">
                <label className="checkLabel">
                  <input
                    type="checkbox"
                    checked={form.channels.includes("database")}
                    onChange={() => channel("database")}
                  />{" "}
                  اعلان داخل برنامه
                </label>
                <label className="checkLabel">
                  <input
                    type="checkbox"
                    checked={form.channels.includes("push")}
                    onChange={() => channel("push")}
                  />{" "}
                  Push Notification
                </label>
              </div>
              <button className="primary" type="submit" disabled={campaignBusy}>
                {campaignBusy
                  ? "در حال ثبت…"
                  : form.scheduled_at
                    ? "زمان‌بندی کمپین"
                    : "ساخت و ارسال"}
              </button>
            </form>
            <section className="panel pushReadiness">
              <Icon name="bell" />
              <h3>وضعیت Push</h3>
              <p>
                اعلان داخل برنامه بدون سرویس خارجی فعال است. Push وب پس از تنظیم
                کلیدهای Firebase و Service Account فعال می‌شود.
              </p>
              <code>FIREBASE_ENABLED=true</code>
              <small>
                Queue `notifications` در RUN-ALL-WINDOWS اجرا می‌شود.
              </small>
            </section>
          </div>
          <section className="table campaignTable">
            <div className="tr th">
              <span>کمپین</span>
              <span>مخاطب</span>
              <span>کانال‌ها</span>
              <span>وضعیت</span>
            </div>
            {campaigns.map((row) => (
              <div className="tr" key={row.id}>
                <span>
                  <b>{row.title}</b>
                  <small>{row.body}</small>
                </span>
                <span>
                  {row.audience_type === "all" ? "همه کاربران" : "گروه هدف"}
                </span>
                <span>
                  {row.channels
                    .map((item) =>
                      item === "database"
                        ? "داخل برنامه"
                        : item === "push"
                          ? "Push"
                          : item,
                    )
                    .join("، ")}
                </span>
                <span>
                  {statusLabel[row.status] || row.status}
                  {!row.sent_at ? (
                    <button
                      className="rowAction"
                      type="button"
                      onClick={() => void dispatch(row.id)}
                    >
                      ارسال
                    </button>
                  ) : null}
                </span>
              </div>
            ))}
            {!campaigns.length ? (
              <div className="emptyState">کمپینی ساخته نشده است.</div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}
