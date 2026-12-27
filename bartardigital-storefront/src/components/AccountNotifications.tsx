"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { enableWebPush } from "@/lib/push";
import { Icon } from "./Icon";

type Row = {
  id: string;
  data: {
    title?: string;
    body?: string;
    action_url?: string | null;
    severity?: string;
  };
  read_at?: string | null;
  created_at: string;
};

export function AccountNotifications() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = () =>
    api
      .notifications()
      .then((r) => setRows(r.data))
      .catch(() => setRows([]));
  useEffect(() => {
    void load();
    const received = () => void load();
    window.addEventListener("bd-notification-received", received);
    return () =>
      window.removeEventListener("bd-notification-received", received);
  }, []);
  async function push() {
    setBusy(true);
    setMessage("");
    try {
      await enableWebPush("storefront", api.registerDevice);
      setMessage("اعلان مرورگر برای این دستگاه فعال شد.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "فعال‌سازی Push انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function read(row: Row) {
    if (!row.read_at) {
      await api.markNotificationRead(row.id).catch(() => undefined);
      setRows((v) =>
        v.map((x) =>
          x.id === row.id ? { ...x, read_at: new Date().toISOString() } : x,
        ),
      );
    }
    if (row.data.action_url) window.location.assign(row.data.action_url);
  }
  async function all() {
    await api.markAllNotificationsRead();
    setRows((v) =>
      v.map((x) => ({ ...x, read_at: x.read_at || new Date().toISOString() })),
    );
  }
  return (
    <section id="notifications" className="accountPanel accountNotifications">
      <div className="accountPanelHead">
        <div>
          <h2>اعلان‌های من</h2>
          <p>
            وضعیت سفارش، مرجوعی، پیام‌های مهم و Push اینجا نمایش داده می‌شود.
          </p>
        </div>
        <div className="notificationTools">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={push}
          >
            <Icon name="bell" />
            {busy ? "در حال فعال‌سازی…" : "فعال‌سازی Push"}
          </button>
          <button type="button" className="textButton" onClick={all}>
            خواندن همه
          </button>
        </div>
      </div>
      {message ? <div className="accountMessage">{message}</div> : null}
      <div className="customerNotificationList">
        {rows.slice(0, 30).map((row) => (
          <button
            type="button"
            key={row.id}
            className={row.read_at ? "" : "unread"}
            onClick={() => read(row)}
          >
            <span
              className={`notificationDot ${row.data.severity || "info"}`}
            />
            <span>
              <b>{row.data.title || "اعلان"}</b>
              <small>{row.data.body || ""}</small>
              <em>{new Date(row.created_at).toLocaleString("fa-IR")}</em>
            </span>
            <Icon name="chevron" />
          </button>
        ))}
        {!rows.length ? (
          <div className="emptyState">هنوز اعلانی برای شما ثبت نشده است.</div>
        ) : null}
      </div>
    </section>
  );
}
