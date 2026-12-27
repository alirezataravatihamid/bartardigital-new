"use client";
import { useRemoteData } from "@/lib/useRemoteData";

import { useCallback } from "react";
import { systemHealth, type SystemHealthData } from "@/lib/api";
import { Icon } from "@/components/Icon";

const bytes = (value?: number | null) => {
  if (value == null) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(index > 1 ? 1 : 0)} ${units[index]}`;
};

export default function SystemHealthPage() {
  const {
    data,
    error,
    loading: busy,
    reload: load,
  } = useRemoteData<SystemHealthData | null>(
    systemHealth,
    null,
    "دریافت وضعیت سیستم انجام نشد.",
  );
  const freePercent =
    data?.storage.total_bytes && data.storage.free_bytes != null
      ? Math.round((data.storage.free_bytes / data.storage.total_bytes) * 100)
      : null;

  return (
    <div className="page wide systemHealthPage">
      <div className="pageHead">
        <div>
          <small>سلامت زیرساخت</small>
          <h1>سلامت و سرعت سیستم</h1>
          <p>
            وضعیت MySQL، Redis، Cache، Queue، Scheduler، بکاپ و فضای دیسک را
            یکجا کنترل کنید.
          </p>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => void load()}
        >
          {busy ? (
            "در حال بررسی…"
          ) : (
            <>
              <Icon name="refresh" /> بررسی مجدد
            </>
          )}
        </button>
      </div>
      {error ? <div className="panel errorBox">{error}</div> : null}
      {data ? (
        <>
          <section
            className={`healthHero ${data.overall ? "healthy" : "warning"}`}
          >
            <div>
              <small>وضعیت کلی</small>
              <strong>
                {data.overall
                  ? "زیرساخت اصلی سالم است"
                  : "نیاز به بررسی زیرساخت"}
              </strong>
            </div>
            <span>
              {data.runtime.environment} · PHP {data.runtime.php}
            </span>
          </section>
          <section className="healthGrid">
            <article>
              <header>
                <b>MySQL / MariaDB</b>
                <em
                  className={`healthDot ${data.database.ok ? "ok" : "bad"}`}
                />
              </header>
              <strong>
                {data.database.ok
                  ? `${data.database.latency_ms ?? "—"} ms`
                  : "قطع"}
              </strong>
              <small>
                {data.database.driver} ·{" "}
                {data.database.version || data.database.error || "—"}
              </small>
            </article>
            <article>
              <header>
                <b>Redis</b>
                <em className={`healthDot ${data.redis.ok ? "ok" : "bad"}`} />
              </header>
              <strong>
                {data.redis.ok ? `${data.redis.latency_ms ?? "—"} ms` : "قطع"}
              </strong>
              <small>
                {data.redis.client} ·{" "}
                {data.redis.response || data.redis.error || "—"}
              </small>
            </article>
            <article>
              <header>
                <b>Cache</b>
                <em className={`healthDot ${data.cache.ok ? "ok" : "bad"}`} />
              </header>
              <strong>{data.cache.store}</strong>
              <small>
                {data.cache.ok
                  ? "خواندن/نوشتن Cache سالم"
                  : data.cache.error || "ناموفق"}
              </small>
            </article>
            <article>
              <header>
                <b>Scheduler</b>
                <em
                  className={`healthDot ${data.scheduler.healthy ? "ok" : "bad"}`}
                />
              </header>
              <strong>
                {data.scheduler.healthy ? "فعال" : "Heartbeat پیدا نشد"}
              </strong>
              <small>
                {data.scheduler.last_heartbeat
                  ? new Date(data.scheduler.last_heartbeat).toLocaleString(
                      "fa-IR",
                    )
                  : "php artisan schedule:work را اجرا کنید"}
              </small>
            </article>
            <article>
              <header>
                <b>Queue / Session</b>
                <em
                  className={`healthDot ${data.queue.connection === "redis" && data.session.driver === "redis" ? "ok" : "warn"}`}
                />
              </header>
              <strong>
                {data.queue.connection} / {data.session.driver}
              </strong>
              <small>پیشنهاد Production: هر دو روی redis</small>
            </article>
            <article>
              <header>
                <b>فضای ذخیره‌سازی</b>
                <em
                  className={`healthDot ${freePercent == null || freePercent > 15 ? "ok" : "warn"}`}
                />
              </header>
              <strong>{bytes(data.storage.free_bytes)} آزاد</strong>
              <small>
                {freePercent == null
                  ? "—"
                  : `${freePercent.toLocaleString("fa-IR")}٪ از ${bytes(data.storage.total_bytes)}`}
              </small>
            </article>
            <article>
              <header>
                <b>آخرین بکاپ</b>
                <em
                  className={`healthDot ${data.backup?.status === "completed" ? "ok" : "warn"}`}
                />
              </header>
              <strong>
                {data.backup?.status === "completed"
                  ? bytes(data.backup.size_bytes)
                  : data.backup?.status || "ندارد"}
              </strong>
              <small>
                {data.backup?.completed_at
                  ? new Date(data.backup.completed_at).toLocaleString("fa-IR")
                  : "از بخش بکاپ یک نسخه بسازید"}
              </small>
            </article>
            <article>
              <header>
                <b>حالت Debug</b>
                <em
                  className={`healthDot ${data.runtime.debug ? "warn" : "ok"}`}
                />
              </header>
              <strong>{data.runtime.debug ? "روشن" : "خاموش"}</strong>
              <small>
                {data.runtime.debug
                  ? "در Production خاموش شود"
                  : "مناسب محیط Production"}
              </small>
            </article>
          </section>
        </>
      ) : (
        <div className="panel emptyState">در حال بررسی زیرساخت…</div>
      )}
    </div>
  );
}
