"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import type { StoreExperiencePayload } from "@/lib/api";

const fmt = (value: number, maximumFractionDigits = 0) => new Intl.NumberFormat("fa-IR", { maximumFractionDigits }).format(value);

export function HomeBartarStory({ stats }: { stats?: StoreExperiencePayload["data"] | null }) {
  const [open, setOpen] = useState(false);
  const items = [
    ["check", `${fmt(stats?.years || 9)} سال`, "کنار شما"],
    ["user", `${fmt(stats?.users || 0)} نفر`, "کاربر فعال"],
    ["box", `${fmt(stats?.products || 0)} محصول`, "قابل خرید"],
    ["cart", `${fmt(stats?.successful_orders || 0)} سفارش`, "خرید موفق"],
    ["shield", `${fmt(stats?.return_free_rate || 100, 1)}٪`, "بدون درخواست مرجوعی"],
    ["refresh", `${fmt(stats?.returning_customers || 0)} نفر`, "مشتری بازگشتی"],
    ["star", `${fmt(stats?.approved_reviews || 0)} دیدگاه`, "تجربه خریداران"],
  ] as const;

  return <section className="homeBartarExperience">
    <div className="bartarReputationStrip">{items.map(([icon,value,label]) => <article key={label}><i><Icon name={icon}/></i><b>{value}</b><span>{label}</span></article>)}</div>
    <article className={`bartarAboutBox ${open ? "open" : ""}`}>
      <div className="bartarAboutCopy">
        <section><h2>فروشگاه اینترنتی برتر دیجیتال</h2><p>حوزه اصلی فروشگاه اینترنتی برتر دیجیتال فروش موبایل، تبلت، ساعت هوشمند و انواع لوازم مرتبط است که فعالیت خود را از سال ۱۳۹۵ در شهر تبریز آغاز نمود. اولویت اصلی ما تعهد واقعی به رضایت مشتری، شفافیت در اطلاعات کالا و تجربه خریدی قابل اعتماد است.</p></section>
        <section><h2>خرید اینترنتی گوشی موبایل</h2><p>اعتماد واقعی در خرید آنلاین با اطلاعات دقیق، مشاوره قبل از خرید، پشتیبانی و خدمات پس از فروش شکل می‌گیرد. تلاش ما این است که مشخصات، قیمت، وضعیت فروشنده و شرایط ارسال را شفاف نمایش دهیم تا تصمیم‌گیری برای مشتری ساده‌تر شود.</p></section>
        <section><h2>شعبه حضوری فروشگاه موبایل و لوازم جانبی برتر دیجیتال در تبریز</h2><p>در راستای توسعه خدمت‌رسانی، فروشگاه حضوری برتر دیجیتال در تبریز برای مشاوره و راهنمایی نزدیک‌تر راه‌اندازی شد. قیمت و موجودی فروشگاه آنلاین مبنای شفاف انتخاب است و کاربران می‌توانند تجربه آنلاین و حضوری را در کنار هم داشته باشند.</p></section>
      </div>
      <button type="button" className="bartarAboutToggle" onClick={() => setOpen((value) => !value)} aria-expanded={open}>{open ? "بستن" : "مشاهده بیشتر"}<Icon name="chevron"/></button>
    </article>
  </section>;
}
