"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { CatalogFacet, CatalogLanding } from "@/lib/api";
import { buildCatalogPath, type CatalogRouteParams } from "@/lib/catalog-route";
import { Icon } from "./Icon";

const formatMoney = (value: string) =>
  value
    .replace(/[۰-۹٠-٩]/g, (digit) =>
      String(
        "۰۱۲۳۴۵۶۷۸۹".includes(digit)
          ? "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)
          : "٠١٢٣٤٥٦٧٨٩".indexOf(digit),
      ),
    )
    .replace(/\D/g, "")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

function initialAttributes(raw?: string): Record<string, string[]> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, string | string[]>;
    return Object.fromEntries(
      Object.entries(parsed)
        .map(([key, value]) => [
          key,
          Array.isArray(value) ? value.map(String) : [String(value)],
        ])
        .filter(([, value]) => value.length),
    );
  } catch {
    return {};
  }
}

export function CatalogFilters({
  categories,
  brands,
  facets,
  initial,
}: {
  categories: CatalogLanding[];
  brands: CatalogLanding[];
  facets: CatalogFacet[];
  initial: CatalogRouteParams;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);
  const [ready, setReady] = useState(false);
  const [priceError, setPriceError] = useState("");
  const mobileRef = useRef<HTMLDivElement>(null);
  const initialBrands = useMemo(
    () =>
      initial.brands
        ? initial.brands.split("~").filter(Boolean)
        : initial.brand
          ? [initial.brand]
          : [],
    [initial.brands, initial.brand],
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState(initial.q || "");
  const [category, setCategory] = useState(initial.category || "");
  const [brandSearch, setBrandSearch] = useState("");
  const [selectedBrands, setSelectedBrands] = useState<string[]>(initialBrands);
  const [selectedAttributes, setSelectedAttributes] = useState<
    Record<string, string[]>
  >(() => initialAttributes(initial.attributes));
  const [minPrice, setMinPrice] = useState(
    formatMoney(initial.min_price || ""),
  );
  const [maxPrice, setMaxPrice] = useState(
    formatMoney(initial.max_price || ""),
  );
  const [inStock, setInStock] = useState(initial.in_stock === "1");
  const [sale, setSale] = useState(initial.sale === "1");
  const [rating, setRating] = useState(initial.rating || "");

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const sync = () => {
      setIsMobile(media.matches);
      setReady(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const signature = JSON.stringify(initial);
  const [previousSignature, setPreviousSignature] = useState(signature);
  if (previousSignature !== signature) {
    setPreviousSignature(signature);
    setQ(initial.q || "");
    setCategory(initial.category || "");
    setSelectedBrands(initialBrands);
    setSelectedAttributes(initialAttributes(initial.attributes));
    setMinPrice(formatMoney(initial.min_price || ""));
    setMaxPrice(formatMoney(initial.max_price || ""));
    setInStock(initial.in_stock === "1");
    setSale(initial.sale === "1");
    setRating(initial.rating || "");
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    const focused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const focusables = () =>
      Array.from(
        mobileRef.current?.querySelectorAll<HTMLElement>(
          "button:not([disabled]),input,select,summary",
        ) ?? [],
      ).filter((el) => el.getClientRects().length);
    focusables()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
      if (event.key === "Tab") {
        const items = focusables(),
          first = items[0],
          last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      focused?.focus();
    };
  }, [mobileOpen]);

  const filteredBrands = useMemo(() => {
    const needle = brandSearch.trim().toLocaleLowerCase("fa");
    return brands
      .filter(
        (item) => !needle || item.name.toLocaleLowerCase("fa").includes(needle),
      )
      .slice(0, 80);
  }, [brands, brandSearch]);

  const attributeSelectionCount = useMemo(
    () =>
      Object.values(selectedAttributes).reduce(
        (sum, values) => sum + values.length,
        0,
      ),
    [selectedAttributes],
  );
  const activeCount = useMemo(
    () =>
      [
        q,
        category,
        selectedBrands.length > 0,
        minPrice,
        maxPrice,
        inStock,
        sale,
        rating,
        attributeSelectionCount > 0,
      ].filter(Boolean).length,
    [
      q,
      category,
      selectedBrands,
      minPrice,
      maxPrice,
      inStock,
      sale,
      rating,
      attributeSelectionCount,
    ],
  );

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string }> = [];
    if (q) chips.push({ key: "q", label: `جستجو: ${q}` });
    if (category)
      chips.push({
        key: "category",
        label:
          categories.find((item) => item.slug === category)?.name || category,
      });
    selectedBrands.forEach((slug) =>
      chips.push({
        key: `brand:${slug}`,
        label: brands.find((item) => item.slug === slug)?.name || slug,
      }),
    );
    Object.entries(selectedAttributes).forEach(([key, values]) =>
      values.forEach((value) =>
        chips.push({
          key: `attr:${encodeURIComponent(key)}:${encodeURIComponent(value)}`,
          label: `${key}: ${value}`,
        }),
      ),
    );
    if (minPrice) chips.push({ key: "min", label: `از ${minPrice} تومان` });
    if (maxPrice) chips.push({ key: "max", label: `تا ${maxPrice} تومان` });
    if (inStock) chips.push({ key: "stock", label: "فقط موجود" });
    if (sale) chips.push({ key: "sale", label: "تخفیف‌دار" });
    if (rating)
      chips.push({
        key: "rating",
        label: `${Number(rating).toLocaleString("fa-IR")} ستاره و بیشتر`,
      });
    return chips;
  }, [
    q,
    category,
    categories,
    selectedBrands,
    brands,
    selectedAttributes,
    minPrice,
    maxPrice,
    inStock,
    sale,
    rating,
  ]);

  const targetPath = useMemo(() => {
    const attributes = Object.fromEntries(
      Object.entries(selectedAttributes).filter(([, values]) => values.length),
    );
    return buildCatalogPath({
      ...initial,
      q: q || undefined,
      category: category || undefined,
      brand: undefined,
      brands: selectedBrands.length ? selectedBrands.join("~") : undefined,
      attributes: Object.keys(attributes).length
        ? JSON.stringify(attributes)
        : undefined,
      min_price: minPrice.replace(/,/g, "") || undefined,
      max_price: maxPrice.replace(/,/g, "") || undefined,
      in_stock: inStock ? "1" : undefined,
      sale: sale ? "1" : undefined,
      rating: rating || undefined,
      page: undefined,
    });
  }, [
    initial,
    q,
    category,
    selectedBrands,
    selectedAttributes,
    minPrice,
    maxPrice,
    inStock,
    sale,
    rating,
  ]);

  const initialFilterPath = useMemo(
    () =>
      buildCatalogPath({
        ...initial,
        brand: undefined,
        brands: initialBrands.length ? initialBrands.join("~") : undefined,
        page: undefined,
      }),
    [initial, initialBrands],
  );

  useEffect(() => {
    if (
      !ready ||
      isMobile ||
      mobileOpen ||
      targetPath === initialFilterPath ||
      (minPrice &&
        maxPrice &&
        Number(minPrice.replace(/,/g, "")) > Number(maxPrice.replace(/,/g, "")))
    )
      return;
    const id = window.setTimeout(
      () => router.replace(targetPath, { scroll: false }),
      q ? 550 : 260,
    );
    return () => window.clearTimeout(id);
  }, [
    targetPath,
    initialFilterPath,
    router,
    isMobile,
    mobileOpen,
    q,
    ready,
    minPrice,
    maxPrice,
  ]);

  function navigate() {
    if (
      minPrice &&
      maxPrice &&
      Number(minPrice.replace(/,/g, "")) > Number(maxPrice.replace(/,/g, ""))
    ) {
      setPriceError("حداقل قیمت نباید بیشتر از حداکثر باشد.");
      return;
    }
    setPriceError("");
    if (targetPath !== pathname) router.push(targetPath);
    setMobileOpen(false);
  }

  function reset() {
    router.push("/products");
    setMobileOpen(false);
  }
  function toggleBrand(slug: string) {
    setSelectedBrands((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug],
    );
  }
  function toggleAttribute(key: string, value: string) {
    setSelectedAttributes((current) => {
      const values = current[key] || [];
      const next = values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value];
      const output = { ...current, [key]: next };
      if (!next.length) delete output[key];
      return output;
    });
  }
  function removeChip(key: string) {
    if (key === "q") setQ("");
    if (key === "category") setCategory("");
    if (key === "min") setMinPrice("");
    if (key === "max") setMaxPrice("");
    if (key === "stock") setInStock(false);
    if (key === "sale") setSale(false);
    if (key === "rating") setRating("");
    if (key.startsWith("brand:"))
      setSelectedBrands((current) =>
        current.filter((item) => item !== key.slice(6)),
      );
    if (key.startsWith("attr:")) {
      const [, encodedKey, encodedValue] = key.split(":");
      toggleAttribute(
        decodeURIComponent(encodedKey || ""),
        decodeURIComponent(encodedValue || ""),
      );
    }
  }

  const renderPanel = () => (
    <aside className="catalogFilters proCatalogFilters finalCatalogFilters">
      <div className="filterTitle">
        <h3>
          <Icon name="filter" /> فیلترها
        </h3>
        {activeCount ? (
          <button type="button" onClick={reset}>
            پاک کردن همه
          </button>
        ) : null}
        <button
          type="button"
          className="filterMobileClose"
          onClick={() => setMobileOpen(false)}
          aria-label="بستن"
        >
          <Icon name="close" />
        </button>
      </div>
      {activeChips.length ? (
        <div className="filterChips">
          {activeChips.map((chip) => (
            <button
              type="button"
              key={chip.key}
              onClick={() => removeChip(chip.key)}
            >
              {chip.label}
              <Icon name="close" />
            </button>
          ))}
        </div>
      ) : null}
      <label className="filterSearch">
        <span>جستجو در نتایج</span>
        <div>
          <Icon name="search" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="نام کالا، مدل یا کد…"
          />
        </div>
      </label>
      <details open>
        <summary>
          <span>دسته‌بندی</span>
          <Icon name="chevron" />
        </summary>
        <div className="filterOptions">
          <label className={!category ? "active" : ""}>
            <input
              type="radio"
              checked={!category}
              onChange={() => setCategory("")}
            />
            <span>همه کالاها</span>
          </label>
          {categories.slice(0, 30).map((item) => (
            <label
              key={item.id}
              className={category === item.slug ? "active" : ""}
            >
              <input
                type="radio"
                checked={category === item.slug}
                onChange={() => setCategory(item.slug)}
              />
              <span>{item.name}</span>
              <small>{item.products_count?.toLocaleString("fa-IR")}</small>
            </label>
          ))}
        </div>
      </details>
      <details open>
        <summary>
          <span>برند</span>
          {selectedBrands.length ? (
            <em>{selectedBrands.length.toLocaleString("fa-IR")}</em>
          ) : null}
          <Icon name="chevron" />
        </summary>
        <div className="brandFilterSearch">
          <Icon name="search" />
          <input
            value={brandSearch}
            onChange={(event) => setBrandSearch(event.target.value)}
            placeholder="جستجوی برند…"
          />
        </div>
        <div className="filterOptions brandOptions">
          {filteredBrands.map((item) => (
            <label
              key={item.id}
              className={selectedBrands.includes(item.slug) ? "active" : ""}
            >
              <input
                type="checkbox"
                checked={selectedBrands.includes(item.slug)}
                onChange={() => toggleBrand(item.slug)}
              />
              <span>{item.name}</span>
              <small>{item.products_count?.toLocaleString("fa-IR")}</small>
            </label>
          ))}
        </div>
      </details>
      {facets.map((facet, facetIndex) => (
        <details
          key={facet.key}
          open={
            facetIndex < 3 || Boolean(selectedAttributes[facet.key]?.length)
          }
          className="dynamicFacet"
        >
          <summary>
            <span>{facet.label}</span>
            {selectedAttributes[facet.key]?.length ? (
              <em>
                {selectedAttributes[facet.key].length.toLocaleString("fa-IR")}
              </em>
            ) : null}
            <Icon name="chevron" />
          </summary>
          <div className="filterOptions facetOptions">
            {facet.values.map((option) => {
              const active = Boolean(
                selectedAttributes[facet.key]?.includes(option.value),
              );
              return (
                <label key={option.value} className={active ? "active" : ""}>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleAttribute(facet.key, option.value)}
                  />
                  <span>{option.value}</span>
                  <small>{option.count.toLocaleString("fa-IR")}</small>
                </label>
              );
            })}
          </div>
        </details>
      ))}
      <details open>
        <summary>
          <span>محدوده قیمت</span>
          <Icon name="chevron" />
        </summary>
        <div className="priceRangeFields">
          <label>
            <span>از</span>
            <input
              inputMode="numeric"
              value={minPrice}
              onChange={(event) => setMinPrice(formatMoney(event.target.value))}
            />
            <small>تومان</small>
          </label>
          <label>
            <span>تا</span>
            <input
              inputMode="numeric"
              value={maxPrice}
              onChange={(event) => setMaxPrice(formatMoney(event.target.value))}
            />
            <small>تومان</small>
          </label>
        </div>
      </details>
      <label className="toggleFilter">
        <span>
          <b>فقط کالاهای موجود</b>
          <small>کالاهای ناموجود نمایش داده نشوند</small>
        </span>
        <input
          type="checkbox"
          checked={inStock}
          onChange={(event) => setInStock(event.target.checked)}
        />
        <i />
      </label>
      <label className="toggleFilter">
        <span>
          <b>فقط تخفیف‌دارها</b>
          <small>پیشنهادهای دارای قیمت قبل تخفیف</small>
        </span>
        <input
          type="checkbox"
          checked={sale}
          onChange={(event) => setSale(event.target.checked)}
        />
        <i />
      </label>
      <details>
        <summary>
          <span>امتیاز کاربران</span>
          <Icon name="chevron" />
        </summary>
        <div className="ratingFilter">
          {[4, 3, 2].map((value) => (
            <label key={value}>
              <input
                type="radio"
                checked={rating === String(value)}
                onChange={() =>
                  setRating(rating === String(value) ? "" : String(value))
                }
              />
              <span className="ratingStars">
                {Array.from({ length: 5 }, (_, index) => (
                  <Icon
                    name="star"
                    key={index}
                    className={index < value ? "on" : ""}
                  />
                ))}
              </span>
              <small>و بیشتر</small>
            </label>
          ))}
        </div>
      </details>
      {priceError ? (
        <p className="storeFilterError" role="alert">
          {priceError}
        </p>
      ) : null}
      <div className="filterActionBar">
        <button
          className="primary filterApply"
          type="button"
          onClick={navigate}
        >
          نمایش نتایج{" "}
          {activeCount ? `(${activeCount.toLocaleString("fa-IR")})` : ""}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <button
        type="button"
        className="catalogMobileFilterButton"
        onClick={() => setMobileOpen(true)}
      >
        <Icon name="filter" />
        <span>فیلترها</span>
        {activeCount ? <b>{activeCount.toLocaleString("fa-IR")}</b> : null}
      </button>
      <div
        ref={mobileRef}
        role="dialog"
        aria-label="فیلتر محصولات"
        aria-modal={mobileOpen ? true : undefined}
        inert={!mobileOpen}
        className={`catalogFilterMobileShell ${mobileOpen ? "open" : ""}`}
      >
        <button
          className="catalogFilterBackdrop"
          type="button"
          aria-label="بستن فیلترها"
          onClick={() => setMobileOpen(false)}
        />
        {renderPanel()}
      </div>
      <div className="catalogFilterDesktop">{renderPanel()}</div>
    </>
  );
}
