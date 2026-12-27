"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogLanding } from "@/lib/api";
import { buildCatalogPath } from "@/lib/catalog-route";
import { Icon } from "./Icon";

function MenuIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>;
}

export function CategoryMegaMenu({ categories }: { categories: CatalogLanding[] }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const topLevel = useMemo(() => categories.filter((item) => !item.parent_id).slice(0, 11), [categories]);
  const [activeId, setActiveId] = useState(topLevel[0]?.id || "");
  const active = topLevel.find((item) => item.id === activeId) || topLevel[0];
  const children = active ? categories.filter((item) => item.parent_id === active.id).slice(0, 24) : [];

  const close = () => { if (detailsRef.current) detailsRef.current.open = false; };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const onPointer = (event: PointerEvent) => {
      const node = detailsRef.current;
      if (node?.open && event.target instanceof Node && !node.contains(event.target)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, []);

  return <details ref={detailsRef} className="btCategoryMenu" onMouseLeave={close} onToggle={(event) => {
    const open = event.currentTarget.open;
    if (open && !activeId && topLevel[0]) setActiveId(topLevel[0].id);
  }}>
    <summary><MenuIcon/><b>دسته‌بندی کالاها</b><span><Icon name="chevron"/></span></summary>
    <div className="btMegaMenu" onMouseLeave={close}>
      <aside>{topLevel.map((category) => <Link
        href={buildCatalogPath({category:category.slug})}
        className={category.id === active?.id ? "active" : ""}
        onMouseEnter={() => setActiveId(category.id)}
        onFocus={() => setActiveId(category.id)}
        onClick={close}
        key={category.id}
      ><span>{category.name}</span><b><Icon name="chevron"/></b></Link>)}</aside>
      <div className="btMegaContent">
        {active ? <section>
          <Link onClick={close} className="btMegaTitle" href={buildCatalogPath({category:active.slug})}>مشاهده همه محصولات {active.name} <span><Icon name="arrow"/></span></Link>
          <div>{children.length ? children.map((item) => <Link onClick={close} href={buildCatalogPath({category:item.slug})} key={item.id}>{item.name}</Link>) : <>
            <Link onClick={close} href={buildCatalogPath({category:active.slug})}>جدیدترین‌های {active.name}</Link>
            <Link onClick={close} href={buildCatalogPath({category:active.slug,sort:"popular"})}>پرفروش‌ترین‌ها</Link>
            <Link onClick={close} href={buildCatalogPath({category:active.slug,sort:"price_asc"})}>اقتصادی‌ترین انتخاب‌ها</Link>
            <Link onClick={close} href={buildCatalogPath({category:active.slug,sort:"rating"})}>بالاترین امتیاز</Link>
          </>}</div>
        </section> : <div className="btMegaEmpty">دسته‌بندی فروشگاه هنوز تکمیل نشده است.</div>}
      </div>
    </div>
  </details>;
}
