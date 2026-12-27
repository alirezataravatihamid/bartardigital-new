"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MenuItem } from "@/lib/api";
import { buildCatalogPath } from "@/lib/catalog-route";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

type MobileCategory = {
  id: string;
  name: string;
  slug: string;
  parent_id?: string | null;
};

const focusableSelector = [
  "a[href]",
  "summary",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function MobileStoreMenu({
  categories,
  menuItems,
}: {
  categories: MobileCategory[];
  menuItems: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const [previousPath, setPreviousPath] = useState(pathname);
  if (previousPath !== pathname) {
    setPreviousPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.getClientRects().length);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="btMobileMenu">
      <button
        ref={triggerRef}
        type="button"
        className="btMobileMenuTrigger"
        aria-label="باز کردن منوی فروشگاه"
        aria-expanded={open}
        aria-controls="mobile-store-menu"
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" />
      </button>

      {open ? (
        <div className="btMobileMenuLayer" role="presentation">
          <button
            type="button"
            className="btMobileMenuBackdrop"
            aria-label="بستن منو"
            onClick={() => setOpen(false)}
          />
          <aside
            ref={drawerRef}
            id="mobile-store-menu"
            className="btMobileDrawer"
            role="dialog"
            aria-modal="true"
            aria-label="منوی فروشگاه"
          >
            <div className="btMobileDrawerTop">
              <Logo />
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="بستن منو"
                onClick={() => setOpen(false)}
              >
                <Icon name="close" />
              </button>
            </div>

            <nav aria-label="دسترسی سریع فروشگاه">
              <Link href="/products" className="strong">
                همه محصولات
              </Link>
              <div className="mobileCategoryTree">
                {categories
                  .filter((category) => !category.parent_id)
                  .map((category) => {
                    const children = categories.filter(
                      (child) => child.parent_id === category.id,
                    );
                    return children.length ? (
                      <details key={category.id}>
                        <summary>
                          {category.name}
                          <Icon name="chevron" />
                        </summary>
                        <div>
                          <Link
                            href={buildCatalogPath({ category: category.slug })}
                          >
                            همه محصولات {category.name}
                          </Link>
                          {children.map((child) => (
                            <Link
                              key={child.id}
                              href={buildCatalogPath({ category: child.slug })}
                            >
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      </details>
                    ) : (
                      <Link
                        key={category.id}
                        href={buildCatalogPath({ category: category.slug })}
                      >
                        {category.name}
                      </Link>
                    );
                  })}
              </div>
              {menuItems.length ? <hr /> : null}
              {menuItems.map((item) => (
                <Link href={item.url || "/products"} key={item.id}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
