"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sidebar } from "./Sidebar";
import { PanelTopbar } from "./PanelTopbar";
import { Icon, type PanelIconName } from "./Icon";

export function PanelChrome({
  children,
  sellerMode,
}: {
  children: React.ReactNode;
  sellerMode: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false),
    [mobile, setMobile] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = matchMedia("(max-width: 979px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [previousPath, setPreviousPath] = useState(pathname);
  if (previousPath !== pathname) {
    setPreviousPath(pathname);
    setMobileOpen(false);
  }
  useEffect(() => {
    if (!mobileOpen || !mobile) return;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () =>
      Array.from(
        navRef.current?.querySelectorAll<HTMLElement>(
          "a[href],button:not([disabled]),input",
        ) ?? [],
      ).filter((el) => el.getClientRects().length > 0);
    focusables()[0]?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
      if (event.key !== "Tab") return;
      const items = focusables(),
        first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [mobileOpen, mobile]);
  if (pathname === "/login") return <>{children}</>;
  const items: Array<[string, string, PanelIconName]> = sellerMode
    ? [
        ["خانه", "/", "home"],
        ["کالاها", "/seller/products", "products"],
        ["سفارش‌ها", "/seller/orders", "orders"],
        ["مالی", "/seller/finance", "accounting"],
      ]
    : [
        ["خانه", "/", "home"],
        ["محصولات", "/products", "products"],
        ["سفارش‌ها", "/orders", "orders"],
        ["گروهی", "/products/bulk-editor", "bulk"],
      ];
  const active = items
    .filter(([, href]) =>
      href === "/" ? pathname === "/" : pathname.startsWith(href),
    )
    .sort((a, b) => b[1].length - a[1].length)[0]?.[1];
  return (
    <div className="panelShell bartarWorkspace">
      <a href="#workspace-content" className="skipPanel">
        رفتن به محتوای صفحه
      </a>
      <div ref={navRef} inert={mobile && !mobileOpen}>
        <Sidebar
          key={pathname}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
      </div>
      {mobileOpen && mobile ? (
        <button
          className="sidebarBackdrop"
          type="button"
          aria-label="بستن منو"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}
      <main className="adminMain" inert={mobile && mobileOpen}>
        <PanelTopbar
          sellerMode={sellerMode}
          onMenuClick={() => setMobileOpen(true)}
        />
        <div id="workspace-content">{children}</div>
      </main>
      <nav
        className="panelBottomNav"
        aria-label="دسترسی سریع موبایل"
        inert={mobile && mobileOpen}
      >
        {items.map(([label, href, icon]) => (
          <Link
            key={href}
            href={href}
            className={active === href ? "active" : ""}
            aria-current={active === href ? "page" : undefined}
          >
            <Icon name={icon} />
            <span>{label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMobileOpen(true)}>
          <Icon name="menu" />
          <span>بیشتر</span>
        </button>
      </nav>
    </div>
  );
}
