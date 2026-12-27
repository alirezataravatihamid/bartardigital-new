"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { adminProducts, sellerOffers } from "@/lib/api";
import { adminGroups, sellerItems } from "@/lib/navigation";
import { Icon } from "./Icon";
import { PanelDialog } from "./PanelDialog";

export function CommandSearch({ sellerMode }: { sellerMode: boolean }) {
  const pathname = usePathname();
  return <CommandSearchBody key={pathname} sellerMode={sellerMode} />;
}

function CommandSearchBody({ sellerMode }: { sellerMode: boolean }) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const [result, setResult] = useState<{
    term: string;
    products: Array<{ id: string; name: string; href: string }>;
  }>({ term: "", products: [] });
  const items = sellerMode
    ? sellerItems
    : adminGroups.flatMap((group) => group.items);
  const normalized = query.trim().replace(/ي/g, "ی").replace(/ك/g, "ک");
  const found = items
    .filter(([label]) => !normalized || label.includes(normalized))
    .slice(0, 12);
  const products =
    normalized.length >= 2 && result.term === normalized ? result.products : [];
  const loading = open && normalized.length >= 2 && result.term !== normalized;
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    let active = true;
    if (!open || normalized.length < 2) return;
    const timer = window.setTimeout(async () => {
      try {
        const result = sellerMode
          ? (await sellerOffers({ q: normalized, per_page: 5 })).data.map(
              (row) => ({
                id: row.id,
                name: row.product.name ?? row.variant.name ?? "کالا",
                href: `/seller/offers?offer=${row.id}`,
              }),
            )
          : (await adminProducts({ q: normalized, per_page: 5 })).data.map(
              (row) => ({
                id: row.id,
                name: row.name,
                href: `/products/${row.id}/edit`,
              }),
            );
        if (active) setResult({ term: normalized, products: result });
      } catch {
        if (active) setResult({ term: normalized, products: [] });
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [normalized, open, sellerMode]);
  return (
    <>
      <button
        className="commandTrigger"
        type="button"
        onClick={() => setOpen(true)}
        aria-label="جستجو در پنل"
      >
        <Icon name="search" />
        <span>دسترسی سریع و جستجوی کالا</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open ? (
        <PanelDialog title="دسترسی سریع" onClose={() => setOpen(false)}>
          <label className="commandInput">
            <Icon name="search" />
            <input
              aria-label="جستجوی بخش یا محصول"
              autoFocus
              value={query}
              placeholder="نام بخش، محصول یا شناسه کالا"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="commandResults">
            {found.length ? <small>بخش‌های پنل</small> : null}
            {found.map(([label, href, icon]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}>
                <Icon name={icon} />
                <span>{label}</span>
                <small>رفتن به بخش</small>
              </Link>
            ))}
            {loading ? <p role="status">در حال جستجوی محصولات…</p> : null}
            {products.length ? <small>محصولات</small> : null}
            {products.map((row) => (
              <Link key={row.id} href={row.href} onClick={() => setOpen(false)}>
                <Icon name="products" />
                {row.name}
              </Link>
            ))}
            {!found.length && !products.length && !loading ? (
              <p>نتیجه‌ای پیدا نشد.</p>
            ) : null}
          </div>
        </PanelDialog>
      ) : null}
    </>
  );
}
