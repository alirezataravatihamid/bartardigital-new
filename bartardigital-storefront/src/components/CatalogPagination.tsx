import Link from "next/link";
import { buildCatalogPath, type CatalogRouteParams } from "@/lib/catalog-route";

export function CatalogPagination({
  current,
  total,
  params,
}: {
  current: number;
  total: number;
  params: CatalogRouteParams;
}) {
  if (total <= 1) return null;
  const pages = Array.from(
    new Set(
      [
        1,
        total,
        current - 2,
        current - 1,
        current,
        current + 1,
        current + 2,
      ].filter((page) => page >= 1 && page <= total),
    ),
  ).sort((a, b) => a - b);
  return (
    <nav className="pagination storePagination" aria-label="صفحه‌بندی محصولات">
      {current > 1 ? (
        <Link
          href={buildCatalogPath({ ...params, page: String(current - 1) })}
          rel="prev"
        >
          قبلی
        </Link>
      ) : null}
      {pages.map((page, index) => (
        <span key={page}>
          {index > 0 && page - pages[index - 1] > 1 ? (
            <span className="paginationGap">…</span>
          ) : null}
          <Link
            className={page === current ? "active" : ""}
            aria-current={page === current ? "page" : undefined}
            href={buildCatalogPath({ ...params, page: String(page) })}
            aria-label={`صفحه ${page.toLocaleString("fa-IR")}`}
          >
            {page.toLocaleString("fa-IR")}
          </Link>
        </span>
      ))}
      {current < total ? (
        <Link
          href={buildCatalogPath({ ...params, page: String(current + 1) })}
          rel="next"
        >
          بعدی
        </Link>
      ) : null}
    </nav>
  );
}
