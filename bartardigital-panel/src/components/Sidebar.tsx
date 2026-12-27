"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "./Icon";

import { adminGroups, sellerItems, type Item } from "@/lib/navigation";

function isActive(pathname: string, url: string) {
  return url === "/" ? pathname === "/" : pathname.startsWith(url);
}

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const sellerMode = process.env.NEXT_PUBLIC_PANEL_MODE === "seller";

  const activeGroup = useMemo(
    () =>
      adminGroups.find((group) =>
        group.items.some(([, url]) => isActive(pathname, url)),
      )?.key || "overview",
    [pathname],
  );
  const [openGroup, setOpenGroup] = useState(activeGroup);
  const [query, setQuery] = useState("");
  const allItems = sellerMode
    ? sellerItems
    : adminGroups.flatMap((group) => group.items);
  const activeUrl = [...allItems]
    .filter(([, url]) => isActive(pathname, url))
    .sort((a, b) => b[1].length - a[1].length)[0]?.[1];

  function renderItem([label, url, icon]: Item) {
    const active = activeUrl === url;
    return (
      <Link
        className={active ? "active" : ""}
        key={url}
        href={url}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
      >
        <span className="navIcon">
          <Icon name={icon} />
        </span>
        <span>{label}</span>
      </Link>
    );
  }

  return (
    <aside
      className={`sidebar finalSidebar ${mobileOpen ? "mobileOpen" : ""}`}
      aria-label="منوی مدیریت"
    >
      <div className="adminLogo">
        <button
          className="sidebarClose"
          type="button"
          onClick={onClose}
          aria-label="بستن منو"
        >
          <Icon name="close" />
        </button>
        <Link className="bdAdminBrand" href="/" aria-label="برتر دیجیتال، داشبورد">
          <Image src="/theme/img/bartardigital-logo.svg" width={120} height={40} alt="برتر دیجیتال" />
          <small>{sellerMode ? "پنل فروشنده" : "پنل مدیریت"}</small>
        </Link>
      </div>

      <label className="sidebarSearch">
        <Icon name="search" />
        <input
          aria-label="پیدا کردن بخش پنل"
          placeholder="پیدا کردن بخش…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      {query ? (
        <nav className="sidebarSearchResults">
          {allItems.filter(([label]) => label.includes(query)).map(renderItem)}
        </nav>
      ) : sellerMode ? (
        <nav className="sellerCompactNav" aria-label="ناوبری پنل فروشنده">
          {sellerItems.map(renderItem)}
        </nav>
      ) : (
        <nav className="groupedSidebarNav" aria-label="ناوبری پنل مدیریت">
          {adminGroups.map((group) => {
            const open = openGroup === group.key;
            return (
              <section
                className={`sidebarGroup ${open ? "open" : ""}`}
                key={group.key}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() =>
                    setOpenGroup((current) =>
                      current === group.key ? "" : group.key,
                    )
                  }
                >
                  <span>
                    <Icon name={group.icon} />
                    {group.label}
                  </span>
                  <Icon name="chevron" />
                </button>
                <div>{group.items.map(renderItem)}</div>
              </section>
            );
          })}
        </nav>
      )}

    </aside>
  );
}
