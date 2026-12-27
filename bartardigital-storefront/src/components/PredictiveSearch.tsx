"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Product } from "@/types/api";
import { toman } from "@/lib/format";
import { buildCatalogPath } from "@/lib/catalog-route";
import { SmartImage } from "./SmartImage";
import { Icon } from "./Icon";

type Suggestions = {
  products: Product[];
  categories: Array<{ id: string; name: string; slug: string }>;
  brands: Array<{ id: string; name: string; slug: string }>;
};
export function PredictiveSearch() {
  const pathname = usePathname();
  return <PredictiveSearchBody key={pathname} />;
}

function PredictiveSearchBody() {
  const router = useRouter(),
    wrap = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(""),
    [open, setOpen] = useState(false),
    [recent, setRecent] = useState<string[]>([]);
  const [result, setResult] = useState<{
    term: string;
    data: Suggestions | null;
    error: string;
  }>({ term: "", data: null, error: "" });
  const term = query.trim();
  const data = term.length >= 2 && result.term === term ? result.data : null;
  const loading = term.length >= 2 && result.term !== term;
  const error = result.term === term ? result.error : "";
  const panelVisible = Boolean(
    open && (data || recent.length || loading || error),
  );
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  useEffect(() => {
    if (term.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      api
        .suggestions(term)
        .then((response) => {
          if (active) setResult({ term, data: response.data, error: "" });
        })
        .catch(() => {
          if (active)
            setResult({
              term,
              data: null,
              error:
                "جستجوی سریع در دسترس نیست؛ برای دیدن نتایج، جستجو را بزنید.",
            });
        });
    }, 280);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);
  function openSearch() {
    try {
      const saved = JSON.parse(
        localStorage.getItem("bd.search.recent") ?? "[]",
      );
      if (Array.isArray(saved))
        setRecent(
          saved.filter((value) => typeof value === "string").slice(0, 6),
        );
    } catch {
      setRecent([]);
    }
    setOpen(true);
  }
  function remember(value: string) {
    const next = [value, ...recent.filter((term) => term !== value)].slice(
      0,
      6,
    );
    setRecent(next);
    try {
      localStorage.setItem("bd.search.recent", JSON.stringify(next));
    } catch {
      setRecent(next);
    }
  }
  function search(value: string) {
    if (!value.trim()) return;
    remember(value.trim());
    setOpen(false);
    router.push(buildCatalogPath({ q: value.trim() }));
  }
  return (
    <div
      className="predictiveSearch btSearchWrap"
      ref={wrap}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
        if (event.key === "ArrowDown") {
          const links =
            wrap.current?.querySelectorAll<HTMLAnchorElement>(".searchPanel a");
          if (document.activeElement instanceof HTMLInputElement) {
            event.preventDefault();
            links?.[0]?.focus();
          }
        }
      }}
    >
      <form
        className="btSearch"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          search(query);
        }}
      >
        <button type="submit" aria-label="جستجو">
          <Icon name="search" />
        </button>
        <input
          aria-label="جستجو در برتر دیجیتال"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={panelVisible}
          aria-controls="store-search-results"
          value={query}
          onFocus={openSearch}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          autoComplete="off"
          placeholder="جستجوی محصول، مدل یا برند"
        />
        {query ? (
          <button
            type="button"
            className="clearSearch"
            aria-label="پاک کردن جستجو"
            onClick={() => setQuery("")}
          >
            <Icon name="close" />
          </button>
        ) : null}
        {loading ? (
          <span
            className="searchSpinner"
            role="status"
            aria-label="در حال جستجو"
          />
        ) : null}
      </form>
      {panelVisible ? (
        <div
          id="store-search-results"
          className="searchPanel btSearchPanel"
          role="dialog"
          aria-label="نتایج جستجو"
        >
          <div className="searchPanelHead">
            <b>{query ? `نتایج «${query}»` : "جستجوهای اخیر"}</b>
            {query ? (
              <Link
                href={buildCatalogPath({ q: query })}
                onClick={() => {
                  remember(query);
                  setOpen(false);
                }}
              >
                مشاهده همه
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRecent([]);
                  try {
                    localStorage.removeItem("bd.search.recent");
                  } catch {
                    setRecent([]);
                  }
                }}
              >
                پاک کردن
              </button>
            )}
          </div>
          {!query ? (
            <div className="recentSearches">
              {recent.map((term) => (
                <button type="button" key={term} onClick={() => search(term)}>
                  <Icon name="clock" />
                  {term}
                </button>
              ))}
            </div>
          ) : null}
          {error ? (
            <p className="searchMessage" role="status">
              {error}
            </p>
          ) : null}
          {data && query.length >= 2 ? (
            <div className="searchSuggestGrid">
              <div className="searchProductResults">
                {data.products.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    onClick={() => {
                      remember(query);
                      setOpen(false);
                    }}
                  >
                    <span className="searchResultImage">
                      <SmartImage src={product.thumbnail_path} alt="" />
                    </span>
                    <span>
                      <b>{product.name}</b>
                      <small>
                        {product.price != null
                          ? toman(product.price)
                          : "ناموجود"}
                      </small>
                    </span>
                  </Link>
                ))}
                {!data.products.length && !loading ? (
                  <p>محصولی پیدا نشد.</p>
                ) : null}
              </div>
              <aside>
                {data.categories.length ? (
                  <div>
                    <b>دسته‌بندی‌ها</b>
                    {data.categories.map((item) => (
                      <Link
                        key={item.id}
                        href={buildCatalogPath({ category: item.slug })}
                        onClick={() => setOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
                {data.brands.length ? (
                  <div>
                    <b>برندها</b>
                    {data.brands.map((item) => (
                      <Link
                        key={item.id}
                        href={buildCatalogPath({ brand: item.slug })}
                        onClick={() => setOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </aside>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
