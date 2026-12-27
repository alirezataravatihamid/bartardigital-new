"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useStoredValue } from "@/lib/storage";
import { Icon } from "./Icon";

type Row = {
  id: string;
  data: { title?: string; body?: string; action_url?: string | null };
  read_at?: string | null;
  created_at: string;
};
type Inbox = { token: string; count: number; rows: Row[] };

export function CustomerNotificationBell() {
  const token = useStoredValue("bd_customer_token");
  const [open, setOpen] = useState(false);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const count = inbox?.token === token ? inbox.count : 0;
  const rows = inbox?.token === token ? inbox.rows : [];

  useEffect(() => {
    if (!token) return;
    let active = true;
    let pending = false;
    const load = () => {
      if (pending) return;
      pending = true;
      Promise.all([api.notificationUnreadCount(), api.notifications()])
        .then(([unread, response]) => {
          if (active)
            setInbox({
              token,
              count: unread.count,
              rows: response.data.slice(0, 6),
            });
        })
        .catch(() => undefined)
        .finally(() => {
          pending = false;
        });
    };
    load();
    const timer = window.setInterval(load, 30000);
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    window.addEventListener("bd-notification-received", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("mousedown", close);
      window.removeEventListener("bd-notification-received", load);
    };
  }, [token]);

  const read = (row: Row) => {
    setOpen(false);
    if (row.read_at) return;
    api
      .markNotificationRead(row.id)
      .then(() =>
        setInbox((current) =>
          current?.token === token
            ? {
                ...current,
                count: Math.max(0, current.count - 1),
                rows: current.rows.map((item) =>
                  item.id === row.id
                    ? { ...item, read_at: new Date().toISOString() }
                    : item,
                ),
              }
            : current,
        ),
      )
      .catch(() => undefined);
  };

  if (!token) return null;
  return (
    <div className="customerBell" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="اعلان‌های حساب"
        aria-expanded={open}
      >
        <Icon name="bell" />
        {count > 0 ? (
          <i>{Math.min(count, 99).toLocaleString("fa-IR")}</i>
        ) : null}
      </button>
      {open ? (
        <div className="customerBellPanel">
          <header>
            <b>اعلان‌ها</b>
            <Link href="/account/notifications" onClick={() => setOpen(false)}>
              مشاهده همه
            </Link>
          </header>
          {rows.map((row) => (
            <Link
              className={row.read_at ? "" : "unread"}
              key={row.id}
              href={row.data.action_url || "/account/notifications"}
              onClick={() => read(row)}
            >
              <b>{row.data.title || "اعلان"}</b>
              <small>{row.data.body || ""}</small>
              <em>{new Date(row.created_at).toLocaleString("fa-IR")}</em>
            </Link>
          ))}
          {!rows.length ? <p>اعلان جدیدی ندارید.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
