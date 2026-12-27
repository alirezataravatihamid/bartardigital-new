"use client";
import { useEffect, useState } from "react";
import {
  backups,
  createBackup,
  deleteBackup,
  downloadBackup,
  settingsGroup,
  updateSettings,
  type DatabaseBackupRow,
} from "@/lib/api";
const size = (v: number) =>
  v > 1024 ** 3
    ? `${(v / 1024 ** 3).toFixed(2)} GB`
    : v > 1024 ** 2
      ? `${(v / 1024 ** 2).toFixed(1)} MB`
      : `${Math.max(1, Math.round(v / 1024))} KB`;
export default function BackupsPage() {
  const [rows, setRows] = useState<DatabaseBackupRow[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [interval, setInterval] = useState(12);
  const [retention, setRetention] = useState(14);
  const [compress, setCompress] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const load = () =>
    Promise.all([backups(), settingsGroup("backup")])
      .then(([r, s]) => {
        setRows(r);
        setEnabled(Boolean(s["backup.enabled"] ?? true));
        setInterval(Number(s["backup.interval_hours"] ?? 12));
        setRetention(Number(s["backup.retention_count"] ?? 14));
        setCompress(Boolean(s["backup.compress"] ?? true));
      })
      .catch((e: unknown) =>
        setMsg(
          e instanceof Error ? e.message : "دریافت نسخه‌های پشتیبان انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);
  const save = async () => {
    await updateSettings([
      { key: "backup.enabled", value: enabled },
      { key: "backup.interval_hours", value: interval },
      { key: "backup.retention_count", value: retention },
      { key: "backup.compress", value: compress },
    ]);
    setMsg("تنظیمات بکاپ ذخیره شد.");
  };
  const create = async () => {
    setBusy(true);
    try {
      const r = await createBackup();
      setMsg(
        r.status === "completed"
          ? "بکاپ جدید ساخته شد."
          : r.error_message || "بکاپ ناموفق بود.",
      );
      await load();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>پشتیبان گیری خودکار پایگاه داده</small>
          <h1>پشتیبان‌گیری دیتابیس</h1>
          <p>
            بکاپ خودکار MySQL/MariaDB، نگهداری نسخه‌ها، دانلود و پاک‌سازی از
            داخل پنل.
          </p>
        </div>
        <button
          type="button"
          className="primary"
          disabled={busy}
          onClick={() => void create()}
        >
          {busy ? "در حال ساخت…" : "ساخت بکاپ الان"}
        </button>
      </div>
      {msg ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => setMsg("")}
        >
          {msg}
        </button>
      ) : null}
      <section className="panel backupSettings">
        <h3>سیاست بکاپ خودکار</h3>
        <label className="checkLabel">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />{" "}
          فعال باشد
        </label>
        <label>
          هر چند ساعت
          <input
            type="number"
            min={1}
            value={interval}
            onChange={(e) => setInterval(Number(e.target.value))}
          />
        </label>
        <label>
          تعداد نسخه نگهداری
          <input
            type="number"
            min={1}
            value={retention}
            onChange={(e) => setRetention(Number(e.target.value))}
          />
        </label>
        <label className="checkLabel">
          <input
            type="checkbox"
            checked={compress}
            onChange={(e) => setCompress(e.target.checked)}
          />{" "}
          فشرده‌سازی Gzip
        </label>
        <button type="button" className="secondary" onClick={() => void save()}>
          ذخیره سیاست
        </button>
      </section>
      <section className="panel">
        <div className="sectionTitleRow">
          <div>
            <small>تاریخچه پشتیبان ها</small>
            <h2>نسخه‌های موجود</h2>
          </div>
          <span>{rows.length.toLocaleString("fa-IR")} نسخه</span>
        </div>
        {rows.map((r) => (
          <div className="backupRow" key={r.id}>
            <span className={`statusBadge ${r.status}`}>
              {r.status === "completed"
                ? "موفق"
                : r.status === "failed"
                  ? "ناموفق"
                  : "در حال ساخت"}
            </span>
            <div>
              <b>{r.name}</b>
              <small>
                {r.completed_at
                  ? new Date(r.completed_at).toLocaleString("fa-IR")
                  : "—"}{" "}
                · {size(r.size_bytes)}
              </small>
              {r.error_message ? <em>{r.error_message}</em> : null}
            </div>
            <div className="rowActions">
              {r.status === "completed" ? (
                <button
                  type="button"
                  className="rowAction"
                  onClick={() => void downloadBackup(r.id, r.name)}
                >
                  دانلود
                </button>
              ) : null}
              <button
                type="button"
                className="rowAction dangerAction"
                onClick={async () => {
                  if (confirm("این بکاپ حذف شود؟")) {
                    await deleteBackup(r.id);
                    await load();
                  }
                }}
              >
                حذف
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
