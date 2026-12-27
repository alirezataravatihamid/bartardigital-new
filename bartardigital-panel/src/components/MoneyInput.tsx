"use client";

import type { InputHTMLAttributes } from "react";

const toEnglishDigits = (value: string) => value
  .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
  .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

export function parseMoney(value: string): number | null {
  const normalized = toEnglishDigits(value).replace(/[^0-9-]/g, "");
  if (!normalized || normalized === "-") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatMoneyInput(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  value: number | null | undefined;
  onValueChange: (value: number | null) => void;
  suffix?: string;
}

export function MoneyInput({ value, onValueChange, suffix = "تومان", className = "", ...props }: MoneyInputProps) {
  return (
    <span className={`moneyInputWrap ${className}`}>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        dir="ltr"
        value={formatMoneyInput(value)}
        onChange={(event) => onValueChange(parseMoney(event.target.value))}
        onFocus={(event) => event.currentTarget.select()}
      />
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}
