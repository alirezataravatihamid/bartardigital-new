"use client";

import { useId, useMemo, useState } from "react";

export interface SalesPoint {
  day: string;
  value: number;
}
export function SalesChart({
  rows,
  label = "فروش",
  unit = "تومان",
}: {
  rows: SalesPoint[];
  label?: string;
  unit?: string;
}) {
  const [days, setDays] = useState(30);
  const id = useId().replace(/:/g, "");
  const series = useMemo(() => {
    const values = new Map(
      rows.map((row) => [row.day.slice(0, 10), Number(row.value)]),
    );
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const last = new Date(`${today}T12:00:00`);
    return Array.from({ length: days }, (_, i) => {
      const day = new Date(last);
      day.setDate(last.getDate() - days + i + 1);
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      return { day: key, value: values.get(key) ?? 0 };
    });
  }, [rows, days]);
  const maximum = Math.max(1, ...series.map((row) => row.value)),
    width = 620,
    height = 180;
  const points = series.map((row, index) => ({
    x: 10 + (index / (series.length - 1)) * (width - 20),
    y: height - 10 - (row.value / maximum) * (height - 25),
    ...row,
  }));
  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`,
    )
    .join(" ");
  return (
    <>
      <div className="chartControls">
        <div>
          {[7, 30].map((value) => (
            <button
              type="button"
              key={value}
              className={value === days ? "active" : ""}
              aria-pressed={value === days}
              onClick={() => setDays(value)}
            >
              {value.toLocaleString("fa-IR")} روز
            </button>
          ))}
        </div>
        <span>
          {label}:{" "}
          <strong>
            {series
              .reduce((sum, row) => sum + row.value, 0)
              .toLocaleString("fa-IR")}
          </strong>{" "}
          {unit}
        </span>
      </div>
      {rows.length ? (
        <div className="workspaceChart">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`نمودار ${label} در ${days} روز`}
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4279c6" stopOpacity=".2" />
                <stop offset="100%" stopColor="#4279c6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((level) => (
              <line
                key={level}
                x1="10"
                x2={width - 10}
                y1={height - 10 - level * (height - 25)}
                y2={height - 10 - level * (height - 25)}
                stroke="#e8edf4"
                strokeDasharray="4 5"
              />
            ))}
            <path
              d={`${line} L${width - 10},${height} L10,${height} Z`}
              fill={`url(#${id})`}
            />
            <path
              d={line}
              stroke="#2a65b6"
              fill="none"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {points.map((point) => (
              <circle
                key={point.day}
                cx={point.x}
                cy={point.y}
                r="4"
                fill="#fff"
                stroke="#2a65b6"
                strokeWidth="2"
              >
                <title>
                  {new Date(point.day + "T12:00:00").toLocaleDateString(
                    "fa-IR",
                  )}
                  : {point.value.toLocaleString("fa-IR")} {unit}
                </title>
              </circle>
            ))}
          </svg>
          <div className="workspaceChartLabels">
            {[
              points[0],
              points[Math.floor(points.length / 2)],
              points.at(-1)!,
            ].map((point) => (
              <span key={point.day}>
                {new Date(point.day + "T12:00:00").toLocaleDateString("fa-IR", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="workspaceChartEmpty">
          هنوز داده‌ای برای نمودار ثبت نشده است.
        </div>
      )}
      <details className="chartData">
        <summary>مشاهده داده‌های نمودار</summary>
        <table>
          <tbody>
            {series.map((row) => (
              <tr key={row.day}>
                <th>
                  {new Date(row.day + "T12:00:00").toLocaleDateString("fa-IR")}
                </th>
                <td>
                  {row.value.toLocaleString("fa-IR")} {unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
