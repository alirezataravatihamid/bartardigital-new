"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

function parts(end: string) {
  const remaining = new Date(end).getTime() - Date.now();
  const delta = Number.isFinite(remaining) ? Math.max(0, remaining) : 0;
  return {
    done: delta <= 0,
    days: Math.floor(delta / 86400000),
    hours: Math.floor((delta % 86400000) / 3600000),
    minutes: Math.floor((delta % 3600000) / 60000),
    seconds: Math.floor((delta % 60000) / 1000),
  };
}

const fa2 = (value: number) =>
  new Intl.NumberFormat("fa-IR", {
    minimumIntegerDigits: 2,
    useGrouping: false,
  }).format(value);

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <span className="saleTimeUnit">
      <b>{fa2(value)}</b>
      <small>{label}</small>
    </span>
  );
}

export function SaleCountdown({
  endsAt,
  compact = false,
  expiredLabel,
}: {
  endsAt?: string | null;
  compact?: boolean;
  expiredLabel?: string;
}) {
  const [snapshot, setSnapshot] = useState<{
    end: string;
    time: ReturnType<typeof parts>;
  } | null>(null);
  const time = snapshot && snapshot.end === endsAt ? snapshot.time : null;
  useEffect(() => {
    if (!endsAt) return;

    let timer: number;
    const tick = () => {
      const next = parts(endsAt);
      setSnapshot({ end: endsAt, time: next });
      if (!next.done) timer = window.setTimeout(tick, 1000);
    };
    timer = window.setTimeout(tick, 0);
    return () => window.clearTimeout(timer);
  }, [endsAt]);

  if (!endsAt || !time) return null;
  if (time.done) {
    return expiredLabel ? (
      <span className="dealLiveBadge">{expiredLabel}</span>
    ) : null;
  }

  if (compact) {
    return (
      <div
        className="saleCountdown saleCountdownV10 compact"
        aria-label="زمان باقی‌مانده فروش ویژه"
      >
        <Icon name="clock" />
        <Unit value={time.days} label="روز" />
        <i>:</i>
        <Unit value={time.hours} label="ساعت" />
        <i>:</i>
        <Unit value={time.minutes} label="دقیقه" />
        <i>:</i>
        <Unit value={time.seconds} label="ثانیه" />
      </div>
    );
  }

  return (
    <div
      className="saleCountdown saleCountdownV10"
      aria-label="زمان باقی‌مانده فروش ویژه"
    >
      <span className="saleCountdownLabel">
        <Icon name="clock" /> زمان باقی‌مانده
      </span>
      <div className="saleCountdownClock">
        <Unit value={time.days} label="روز" />
        <i>:</i>
        <Unit value={time.hours} label="ساعت" />
        <i>:</i>
        <Unit value={time.minutes} label="دقیقه" />
        <i>:</i>
        <Unit value={time.seconds} label="ثانیه" />
      </div>
    </div>
  );
}
