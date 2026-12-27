"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

const persianMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const weekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const fa = new Intl.NumberFormat("fa-IR", { useGrouping: false });
const persianPartsFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const displayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

function persianParts(date: Date) {
  const parts = persianPartsFormatter.formatToParts(date);
  const get = (type: string) =>
    Number(
      (parts.find((part) => part.type === type)?.value || "0").replace(
        /[۰-۹]/g,
        (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)),
      ),
    );
  return { year: get("year"), month: get("month"), day: get("day") };
}
function noon(date: Date) {
  const next = new Date(date);
  next.setHours(12, 0, 0, 0);
  return next;
}
function firstOfPersianMonth(date: Date) {
  let cursor = noon(date);
  for (let index = 0; index < 35; index += 1) {
    if (persianParts(cursor).day === 1) return cursor;
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() - 1,
      12,
    );
  }
  return noon(date);
}
function toLocalValue(date: Date, withTime: boolean) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const base = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return withTime
    ? `${base}T${pad(date.getHours())}:${pad(date.getMinutes())}`
    : base;
}
function parseValue(value?: string | null) {
  if (!value) return null;
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function PersianDateTimePicker({
  value,
  onChange,
  withTime = true,
  placeholder = "انتخاب تاریخ",
  className = "",
  disabled = false,
  clearable = true,
}: {
  value?: string | null;
  onChange: (value: string) => void;
  withTime?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  clearable?: boolean;
}) {
  const selected = useMemo(() => parseValue(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(() => selected || new Date());
  const [hour, setHour] = useState(() => selected?.getHours() ?? 12);
  const [minute, setMinute] = useState(() => selected?.getMinutes() ?? 0);
  const root = useRef<HTMLDivElement>(null);

  const [previousValue, setPreviousValue] = useState(value);
  if (previousValue !== value) {
    setPreviousValue(value);
    if (selected) {
      setViewDate(selected);
      setHour(selected.getHours());
      setMinute(selected.getMinutes());
    }
  }

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const first = useMemo(() => firstOfPersianMonth(viewDate), [viewDate]);
  const headerParts = persianParts(first);
  const offset = (first.getDay() + 1) % 7;
  const cells = useMemo(
    () =>
      Array.from(
        { length: 42 },
        (_, index) =>
          new Date(
            first.getFullYear(),
            first.getMonth(),
            first.getDate() + index - offset,
            12,
          ),
      ),
    [first, offset],
  );

  const choose = (date: Date) => {
    const next = new Date(date);
    next.setHours(withTime ? hour : 12, withTime ? minute : 0, 0, 0);
    onChange(toLocalValue(next, withTime));
    if (!withTime) setOpen(false);
  };
  const applyTime = () => {
    const base = selected ? new Date(selected) : new Date(viewDate);
    base.setHours(hour, minute, 0, 0);
    onChange(toLocalValue(base, true));
    setOpen(false);
  };
  const moveMonth = (direction: -1 | 1) => {
    const base = new Date(first);
    base.setDate(base.getDate() + (direction > 0 ? 34 : -2));
    setViewDate(firstOfPersianMonth(base));
  };
  const isSelected = (date: Date) =>
    selected &&
    date.getFullYear() === selected.getFullYear() &&
    date.getMonth() === selected.getMonth() &&
    date.getDate() === selected.getDate();
  const today = new Date();
  const isToday = (date: Date) =>
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();

  return (
    <div className={`persianDatePicker ${className}`} ref={root}>
      <button
        type="button"
        className="persianDateTrigger"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="dateIcon">
          <Icon name="calendar" />
        </span>
        <span>
          {selected
            ? `${displayFormatter.format(selected)}${withTime ? `، ${fa.format(selected.getHours()).padStart(2, "۰")}:${fa.format(selected.getMinutes()).padStart(2, "۰")}` : ""}`
            : placeholder}
        </span>
        <span className="dateChevron">
          <Icon name="chevron" />
        </span>
      </button>
      {open ? (
        <div
          className="persianCalendar"
          role="dialog"
          aria-label="انتخاب تاریخ شمسی"
        >
          <div className="persianCalendarHead">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              aria-label="ماه قبل"
            >
              <Icon name="chevron" className="dateChevron dateChevronPrev" />
            </button>
            <strong>
              {persianMonths[Math.max(0, headerParts.month - 1)]}{" "}
              {fa.format(headerParts.year)}
            </strong>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              aria-label="ماه بعد"
            >
              <Icon name="chevron" className="dateChevron dateChevronNext" />
            </button>
          </div>
          <div className="persianWeekDays">
            {weekDays.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="persianDays">
            {cells.map((date) => {
              const parts = persianParts(date);
              const inMonth =
                parts.year === headerParts.year &&
                parts.month === headerParts.month;
              return (
                <button
                  type="button"
                  key={date.toISOString()}
                  className={`${inMonth ? "" : "outside"} ${isSelected(date) ? "selected" : ""} ${isToday(date) ? "today" : ""}`}
                  onClick={() => choose(date)}
                >
                  {fa.format(parts.day)}
                </button>
              );
            })}
          </div>
          {withTime ? (
            <div className="persianTimeRow">
              <label>
                <span>ساعت</span>
                <select
                  value={hour}
                  onChange={(event) => setHour(Number(event.target.value))}
                >
                  {Array.from({ length: 24 }, (_, value) => (
                    <option key={value} value={value}>
                      {fa.format(value).padStart(2, "۰")}
                    </option>
                  ))}
                </select>
              </label>
              <span className="timeSeparator">:</span>
              <label>
                <span>دقیقه</span>
                <select
                  value={minute}
                  onChange={(event) => setMinute(Number(event.target.value))}
                >
                  {Array.from({ length: 12 }, (_, index) => index * 5).map(
                    (value) => (
                      <option key={value} value={value}>
                        {fa.format(value).padStart(2, "۰")}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <button className="dateApply" type="button" onClick={applyTime}>
                ثبت
              </button>
            </div>
          ) : null}
          <div className="persianCalendarFoot">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewDate(now);
                choose(now);
              }}
            >
              امروز
            </button>
            {clearable ? (
              <button
                type="button"
                className="dangerAction"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                پاک کردن
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function PersianTimePicker({
  value,
  onChange,
  className = "",
}: {
  value?: string | null;
  onChange: (value: string) => void;
  className?: string;
}) {
  const [hourText = "09", minuteText = "00"] = (value || "09:00").split(":");
  const hour = Number(hourText) || 0;
  const minute = Number(minuteText) || 0;
  return (
    <div className={`persianTimePicker ${className}`}>
      <span>◷</span>
      <select
        value={hour}
        onChange={(event) =>
          onChange(
            `${String(Number(event.target.value)).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          )
        }
      >
        {Array.from({ length: 24 }, (_, item) => (
          <option key={item} value={item}>
            {fa.format(item).padStart(2, "۰")}
          </option>
        ))}
      </select>
      <b>:</b>
      <select
        value={minute}
        onChange={(event) =>
          onChange(
            `${String(hour).padStart(2, "0")}:${String(Number(event.target.value)).padStart(2, "0")}`,
          )
        }
      >
        {Array.from({ length: 12 }, (_, index) => index * 5).map((item) => (
          <option key={item} value={item}>
            {fa.format(item).padStart(2, "۰")}
          </option>
        ))}
      </select>
    </div>
  );
}
