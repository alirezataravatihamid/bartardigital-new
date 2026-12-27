"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  {
    href: "/",
    label: "خانه",
    path: <path d="m4 10 8-7 8 7v10h-5v-6H9v6H4V10Z" />,
  },
  {
    href: "/products",
    label: "دسته‌ها",
    path: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
  },
  {
    href: "/search",
    label: "جستجو",
    path: (
      <>
        <circle cx="10.5" cy="10.5" r="5.5" />
        <path d="m15 15 5 5" />
      </>
    ),
  },
  {
    href: "/cart",
    label: "سبد",
    path: (
      <>
        <path d="M3 5h2l2 9h10l2-7H6" />
        <circle cx="9" cy="19" r="1" />
        <circle cx="17" cy="19" r="1" />
      </>
    ),
  },
  {
    href: "/account",
    label: "حساب من",
    path: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 20c.6-4 3-6 7-6s6.4 2 7 6" />
      </>
    ),
  },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/product/")) return null;
  return (
    <nav className="btMobileBottomNav" aria-label="دسترسی سریع موبایل">
      {items.map((item) => (
        <Link
          className={
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href))
              ? "active"
              : ""
          }
          key={item.href}
          href={item.href}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {item.path}
          </svg>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
