"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ApiValidationError,
  createSellerOffer,
  createSellerProductRequest,
  sellerCatalog,
  sellerOffers,
  sellerOptions,
  sellerProductRequests,
  type CatalogOptions,
  type SellerCatalogProduct,
  type SellerOfferRow,
  type SellerProductRequestRow,
} from "@/lib/api";
import { MoneyInput } from "@/components/MoneyInput";
import { MediaLibraryInline } from "@/components/MediaLibraryInline";
import { RichEditor } from "@/components/RichEditor";

type Tab = "mine" | "catalog" | "request" | "requests";
type OfferDraft = {
  variant_id: string;
  seller_sku: string;
  price: number;
  compare_at_price: number | null;
  warranty: string;
  lead_time_days: number;
  stock: number;
  low_stock_threshold: number;
};
type VariantDraft = {
  key: string;
  name: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  lead_time_days: number;
  weight_grams: number | null;
  image_path: string;
  attributesText: string;
};
const newVariant = (): VariantDraft => ({
  key: Math.random().toString(36).slice(2),
  name: "نسخه اصلی",
  sku: "",
  price: 0,
  compare_at_price: null,
  stock: 0,
  lead_time_days: 0,
  weight_grams: null,
  image_path: "",
  attributesText: "",
});
const parseAttributes = (text: string): Record<string, string> => {
  const attributes: Record<string, string> = {};
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const separator = line.includes(":")
      ? ":"
      : line.includes("=")
        ? "="
        : null;
    if (!separator) continue;
    const [rawKey, ...parts] = line.split(separator);
    const key = rawKey.trim();
    const value = parts.join(separator).trim();
    if (key && value) attributes[key] = value;
  }
  return attributes;
};
const toman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;
const statusLabel: Record<string, string> = {
  pending: "در انتظار بررسی",
  approved: "فعال",
  rejected: "رد شده",
  active: "فعال",
  inactive: "غیرفعال",
  out_of_stock: "ناموجود",
};

export function SellerProductsClient({
  initialTab = "mine",
}: {
  initialTab?: string;
}) {
  const [tab, setTab] = useState<Tab>(
    ["mine", "catalog", "request", "requests"].includes(initialTab)
      ? (initialTab as Tab)
      : "mine",
  );
  const [offerPage, setOfferPage] = useState(1);
  const [offerLastPage, setOfferLastPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${offerPage}:${refresh}`;
  const loading = loadedKey !== requestKey;
  const [offers, setOffers] = useState<SellerOfferRow[]>([]);
  const [requests, setRequests] = useState<SellerProductRequestRow[]>([]);
  const [options, setOptions] = useState<CatalogOptions>({
    categories: [],
    brands: [],
  });
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<SellerCatalogProduct[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<{
    product: SellerCatalogProduct;
    variant: SellerCatalogProduct["variants"][number];
  } | null>(null);
  const [offer, setOffer] = useState<OfferDraft>({
    variant_id: "",
    seller_sku: "",
    price: 0,
    compare_at_price: null,
    warranty: "",
    lead_time_days: 0,
    stock: 0,
    low_stock_threshold: 2,
  });
  const [request, setRequest] = useState({
    category_id: "",
    brand_id: "",
    name: "",
    sku: "",
    short_description: "",
    description: "",
    thumbnail_path: "",
    gallery: [] as string[],
    variants: [newVariant()],
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setRefresh((value) => value + 1);
  };
  useEffect(() => {
    let active = true;
    sellerOffers({ page: offerPage, per_page: 24 })
      .then((result) => {
        if (active) {
          setOffers(result.data);
          setOfferLastPage(result.meta?.last_page ?? 1);
        }
      })
      .catch((error) => {
        if (active)
          setMessage(
            error instanceof Error ? error.message : "دریافت کالاها انجام نشد.",
          );
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [offerPage, refresh, requestKey]);
  useEffect(() => {
    let active = true;
    Promise.all([sellerProductRequests(), sellerOptions()])
      .then(([requestRows, opts]) => {
        if (!active) return;
        setRequests(requestRows || []);
        setOptions(opts);
        setRequest((current) =>
          current.category_id
            ? current
            : { ...current, category_id: opts.categories[0]?.id || "" },
        );
      })
      .catch((error) => {
        if (active)
          setMessage(
            error instanceof Error
              ? error.message
              : "دریافت اطلاعات انجام نشد.",
          );
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (tab !== "catalog") return;
    let active = true;
    const timer = setTimeout(() => {
      sellerCatalog(query)
        .then((rows) => {
          if (active) setCatalog(rows);
        })
        .catch(() => {
          if (active) {
            setCatalog([]);
            setMessage("جستجوی کاتالوگ انجام نشد. دوباره تلاش کنید.");
          }
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, tab, refresh]);

  const activeOffers = useMemo(
    () => offers.filter((row) => row.status === "active").length,
    [offers],
  );
  const pendingRequests = useMemo(
    () => requests.filter((row) => row.status === "pending").length,
    [requests],
  );
  function pick(
    product: SellerCatalogProduct,
    variant: SellerCatalogProduct["variants"][number],
  ) {
    setSelectedVariant({ product, variant });
    setErrors({});
    setOffer({
      variant_id: variant.id,
      seller_sku: "",
      price: 0,
      compare_at_price: null,
      warranty: "",
      lead_time_days: 0,
      stock: 1,
      low_stock_threshold: 2,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function saveOffer(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await createSellerOffer(offer);
      setMessage(
        "پیشنهاد فروش شما ثبت شد و از همین حالا در صفحه محصول قابل انتخاب است.",
      );
      setSelectedVariant(null);
      await load();
      setTab("mine");
    } catch (error) {
      if (error instanceof ApiValidationError) setErrors(error.errors);
      setMessage(
        error instanceof Error ? error.message : "ثبت پیشنهاد انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }
  const patchVariant = (index: number, changes: Partial<VariantDraft>) =>
    setRequest((current) => ({
      ...current,
      variants: current.variants.map((row, i) =>
        i === index ? { ...row, ...changes } : row,
      ),
    }));
  async function submitRequest(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const allAttributes: Record<string, string[]> = {};
      request.variants.forEach((row) =>
        Object.entries(parseAttributes(row.attributesText)).forEach(
          ([key, value]) => {
            allAttributes[key] = Array.from(
              new Set<string>([...(allAttributes[key] || []), value]),
            );
          },
        ),
      );
      await createSellerProductRequest({
        ...request,
        attributes: allAttributes,
        variants: request.variants.map((row) => ({
          name: row.name,
          sku: row.sku,
          price: row.price,
          compare_at_price: row.compare_at_price,
          stock: row.stock,
          lead_time_days: row.lead_time_days,
          weight_grams: row.weight_grams,
          image_path: row.image_path || null,
          attributes: parseAttributes(row.attributesText),
        })),
      });
      setMessage(
        "درخواست کالا ثبت شد. پس از بررسی مدیر، کالا با پیشنهاد فروش شما فعال می‌شود.",
      );
      setRequest({
        category_id: options.categories[0]?.id || "",
        brand_id: "",
        name: "",
        sku: "",
        short_description: "",
        description: "",
        thumbnail_path: "",
        gallery: [],
        variants: [newVariant()],
      });
      await load();
      setTab("requests");
    } catch (error) {
      if (error instanceof ApiValidationError) setErrors(error.errors);
      setMessage(
        error instanceof Error ? error.message : "ارسال درخواست انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page sellerProductsPage">
      <div className="pageHead">
        <div>
          <small>کاتالوگ فروشنده</small>
          <h1>مدیریت کالاهای فروشگاه من</h1>
          <p>
            روی کالای موجود پیشنهاد قیمت بدهید یا کالای جدید را برای بررسی مدیر
            ثبت کنید.
          </p>
        </div>
        <div className="sellerQuickStats">
          <span>
            <b>{activeOffers.toLocaleString("fa-IR")}</b> پیشنهاد فعال در این
            صفحه
          </span>
          <span>
            <b>{pendingRequests.toLocaleString("fa-IR")}</b> درخواست در بررسی
          </span>
        </div>
      </div>
      <div className="sellerCatalogTabs">
        {(
          [
            ["mine", "کالاهای من"],
            ["catalog", "افزودن از کاتالوگ"],
            ["request", "ثبت کالای جدید"],
            ["requests", "وضعیت درخواست‌ها"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            type="button"
            className={tab === key ? "active" : ""}
            key={key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "mine" && loading ? (
        <div className="workspaceEmpty" role="status">
          در حال دریافت کالاها…
        </div>
      ) : null}
      {tab === "mine" ? (
        <section className="sellerProductGrid">
          {offers.map((row) => (
            <article className="sellerProductCard" key={row.id}>
              <div className="sellerProductImage">
                {row.product.thumbnail_path ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={row.product.thumbnail_path}
                    alt={row.product.name || "کالا"}
                  />
                ) : (
                  <span>BD</span>
                )}
              </div>
              <div>
                <small>
                  {row.product.brand || row.product.category || "کالا"}
                </small>
                <h3>{row.product.name}</h3>
                <p>{row.variant.name || row.variant.sku}</p>
                <div className="sellerCardMeta">
                  <span>{toman(row.price)}</span>
                  <span>{row.stock.toLocaleString("fa-IR")} عدد</span>
                  <em
                    className={`statusBadge ${row.status !== "active" ? "archived" : ""}`}
                  >
                    {statusLabel[row.status] || row.status}
                  </em>
                </div>
                <Link
                  className="sellerProductEditLink"
                  href={`/seller/offers?offer=${row.id}`}
                >
                  ویرایش قیمت و موجودی
                </Link>
              </div>
            </article>
          ))}
          {!offers.length && !loading ? (
            <div className="emptyState sellerEmpty">
              <b>هنوز کالایی ارائه نکرده‌اید.</b>
              <span>از تب «افزودن از کاتالوگ» شروع کنید.</span>
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "mine" && offerLastPage > 1 ? (
        <div className="sellerListPagination">
          <span>
            صفحه {offerPage.toLocaleString("fa-IR")} از{" "}
            {offerLastPage.toLocaleString("fa-IR")}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={offerPage <= 1 || loading}
            onClick={() => setOfferPage((p) => p - 1)}
          >
            قبلی
          </button>
          <button
            type="button"
            className="secondary"
            disabled={offerPage >= offerLastPage || loading}
            onClick={() => setOfferPage((p) => p + 1)}
          >
            بعدی
          </button>
        </div>
      ) : null}

      {tab === "catalog" ? (
        <>
          <section className="sellerCatalogSearch">
            <div>
              <h2>کالای موردنظر را پیدا کنید</h2>
              <p>
                اگر کالا قبلا در برتر دیجیتال ساخته شده، فقط قیمت و موجودی
                خودتان را ثبت کنید.
              </p>
            </div>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="نام کالا، مدل یا SKU…"
              autoFocus
            />
          </section>
          {selectedVariant ? (
            <form
              className="editorSection sellerOfferCreate"
              onSubmit={saveOffer}
            >
              <header>
                <div>
                  <small>پیشنهاد فروش</small>
                  <h2>{selectedVariant.product.name}</h2>
                  <p>
                    {selectedVariant.variant.name} ·{" "}
                    {selectedVariant.variant.sku}
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setSelectedVariant(null)}
                >
                  بستن فرم
                </button>
              </header>
              <div className="formGrid three">
                <label>
                  قیمت فروش
                  <MoneyInput
                    value={offer.price}
                    onValueChange={(value) =>
                      setOffer({ ...offer, price: value || 0 })
                    }
                  />
                  {errors.price ? (
                    <span className="invalid-feedback">{errors.price[0]}</span>
                  ) : null}
                </label>
                <label>
                  قیمت قبل تخفیف
                  <MoneyInput
                    value={offer.compare_at_price}
                    onValueChange={(value) =>
                      setOffer({ ...offer, compare_at_price: value })
                    }
                  />
                </label>
                <label>
                  موجودی
                  <MoneyInput
                    suffix="عدد"
                    value={offer.stock}
                    onValueChange={(value) =>
                      setOffer({ ...offer, stock: value || 0 })
                    }
                  />
                </label>
                <label>
                  SKU فروشنده
                  <input
                    value={offer.seller_sku}
                    onChange={(e) =>
                      setOffer({ ...offer, seller_sku: e.target.value })
                    }
                  />
                </label>
                <label>
                  زمان آماده‌سازی (روز)
                  <input
                    type="number"
                    min="0"
                    value={offer.lead_time_days}
                    onChange={(e) =>
                      setOffer({
                        ...offer,
                        lead_time_days: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  حد هشدار
                  <input
                    type="number"
                    min="0"
                    value={offer.low_stock_threshold}
                    onChange={(e) =>
                      setOffer({
                        ...offer,
                        low_stock_threshold: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="fullSpan">
                  توضیح گارانتی
                  <input
                    value={offer.warranty}
                    onChange={(e) =>
                      setOffer({ ...offer, warranty: e.target.value })
                    }
                    placeholder="گارانتی کالا"
                  />
                </label>
              </div>
              <button className="primary" disabled={busy}>
                {busy ? "در حال ثبت…" : "ثبت پیشنهاد فروش"}
              </button>
            </form>
          ) : null}
          <section className="sellerCatalogResults">
            {catalog.map((product) => (
              <article key={product.id}>
                <div className="sellerCatalogProductHead">
                  <div className="sellerCatalogThumb">
                    {product.thumbnail_path ? (
                      <img
                        loading="lazy"
                        decoding="async"
                        src={product.thumbnail_path}
                        alt={product.name}
                      />
                    ) : (
                      <span>BD</span>
                    )}
                  </div>
                  <div>
                    <small>
                      {[product.brand, product.category]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    <h3>{product.name}</h3>
                    <code>{product.sku || "—"}</code>
                  </div>
                </div>
                <div className="sellerVariantRows">
                  {product.variants.map((variant) => (
                    <div key={variant.id}>
                      <span>
                        <b>{variant.name}</b>
                        <small>
                          {Object.entries(variant.attributes || {})
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" · ")}
                        </small>
                      </span>
                      {variant.already_offered ? (
                        <em className="statusBadge">قبلا ارائه کرده‌اید</em>
                      ) : (
                        <button
                          className="secondary"
                          type="button"
                          onClick={() => pick(product, variant)}
                        >
                          ارائه این تنوع
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            ))}
            {!catalog.length ? (
              <div className="emptyState">
                نام یا مدل کالا را جستجو کنید. اگر پیدا نشد از تب «ثبت کالای
                جدید» استفاده کنید.
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      {tab === "request" ? (
        <form className="sellerNewProductForm" onSubmit={submitRequest}>
          <section className="editorSection">
            <header>
              <div>
                <small>درخواست کالای جدید</small>
                <h2>ثبت کالای جدید برای بررسی</h2>
                <p>
                  کالای جدید ابتدا توسط مدیر بررسی می‌شود؛ بعد از بررسی، پیشنهاد
                  فروش شما به‌صورت خودکار روی آن فعال می‌شود.
                </p>
              </div>
            </header>
            <div className="formGrid">
              <label>
                نام کامل کالا
                <input
                  className={errors.name ? "is-invalid" : ""}
                  value={request.name}
                  onChange={(e) =>
                    setRequest({ ...request, name: e.target.value })
                  }
                  required
                />
                {errors.name ? (
                  <span className="invalid-feedback">{errors.name[0]}</span>
                ) : null}
              </label>
              <label>
                SKU مادر
                <input
                  dir="ltr"
                  value={request.sku}
                  onChange={(e) =>
                    setRequest({ ...request, sku: e.target.value })
                  }
                />
              </label>
              <label>
                دسته‌بندی
                <select
                  value={request.category_id}
                  onChange={(e) =>
                    setRequest({ ...request, category_id: e.target.value })
                  }
                  required
                >
                  <option value="">انتخاب…</option>
                  {options.categories.map((row) => (
                    <option value={row.id} key={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                برند
                <select
                  value={request.brand_id}
                  onChange={(e) =>
                    setRequest({ ...request, brand_id: e.target.value })
                  }
                >
                  <option value="">بدون برند</option>
                  {options.brands.map((row) => (
                    <option value={row.id} key={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              توضیح کوتاه
              <textarea
                rows={3}
                value={request.short_description}
                onChange={(e) =>
                  setRequest({ ...request, short_description: e.target.value })
                }
              />
            </label>
            <RichEditor
              value={request.description}
              onChange={(value) =>
                setRequest({ ...request, description: value })
              }
            />
          </section>
          <section className="editorSection">
            <header>
              <div>
                <small>رسانه</small>
                <h2>تصویر اصلی و گالری</h2>
              </div>
            </header>
            <MediaLibraryInline
              multiple
              selectedUrls={[request.thumbnail_path, ...request.gallery].filter(
                Boolean,
              )}
              onUse={(items) =>
                setRequest({
                  ...request,
                  thumbnail_path: items[0]?.url || "",
                  gallery: items.slice(1).map((item) => item.url),
                })
              }
            />
          </section>
          <section className="editorSection">
            <header>
              <div>
                <small>تنوع‌ها</small>
                <h2>تنوع‌ها، قیمت و موجودی</h2>
                <p>هر ترکیب ویژگی را به صورت یک تنوع مستقل ثبت کنید.</p>
              </div>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setRequest((current) => ({
                    ...current,
                    variants: [...current.variants, newVariant()],
                  }))
                }
              >
                افزودن تنوع
              </button>
            </header>
            <div className="sellerRequestVariants">
              {request.variants.map((row, index) => (
                <article key={row.key}>
                  <div className="variantRequestHead">
                    <b>تنوع {Number(index + 1).toLocaleString("fa-IR")}</b>
                    {request.variants.length > 1 ? (
                      <button
                        type="button"
                        className="rowAction dangerAction"
                        onClick={() =>
                          setRequest((current) => ({
                            ...current,
                            variants: current.variants.filter(
                              (_, i) => i !== index,
                            ),
                          }))
                        }
                      >
                        حذف
                      </button>
                    ) : null}
                  </div>
                  <div className="formGrid three">
                    <label>
                      نام تنوع
                      <input
                        value={row.name}
                        onChange={(e) =>
                          patchVariant(index, { name: e.target.value })
                        }
                        required
                      />
                    </label>
                    <label>
                      SKU
                      <input
                        dir="ltr"
                        value={row.sku}
                        onChange={(e) =>
                          patchVariant(index, { sku: e.target.value })
                        }
                        required
                      />
                    </label>
                    <label>
                      قیمت
                      <MoneyInput
                        value={row.price}
                        onValueChange={(value) =>
                          patchVariant(index, { price: value || 0 })
                        }
                      />
                    </label>
                    <label>
                      قیمت قبل تخفیف
                      <MoneyInput
                        value={row.compare_at_price}
                        onValueChange={(value) =>
                          patchVariant(index, { compare_at_price: value })
                        }
                      />
                    </label>
                    <label>
                      موجودی
                      <input
                        type="number"
                        min="0"
                        value={row.stock}
                        onChange={(e) =>
                          patchVariant(index, { stock: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      آماده‌سازی (روز)
                      <input
                        type="number"
                        min="0"
                        value={row.lead_time_days}
                        onChange={(e) =>
                          patchVariant(index, {
                            lead_time_days: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label>
                      تصویر تنوع
                      <select
                        value={row.image_path}
                        onChange={(e) =>
                          patchVariant(index, { image_path: e.target.value })
                        }
                      >
                        <option value="">تصویر اصلی محصول</option>
                        {[request.thumbnail_path, ...request.gallery]
                          .filter(Boolean)
                          .map((url, imageIndex) => (
                            <option value={url} key={`${url}-${imageIndex}`}>
                              رسانه{" "}
                              {Number(imageIndex + 1).toLocaleString("fa-IR")}
                            </option>
                          ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    ویژگی‌های این تنوع
                    <textarea
                      rows={4}
                      value={row.attributesText}
                      onChange={(e) =>
                        patchVariant(index, { attributesText: e.target.value })
                      }
                    />
                  </label>
                </article>
              ))}
            </div>
          </section>
          <div className="stickySellerSubmit">
            <div>
              <b>ارسال برای بررسی مدیر</b>
              <small>
                بعد از بررسی، کالا در سایت منتشر و پیشنهاد شما فعال می‌شود.
              </small>
            </div>
            <button className="primary" disabled={busy}>
              {busy ? "در حال ارسال…" : "ثبت درخواست کالا"}
            </button>
          </div>
        </form>
      ) : null}

      {tab === "requests" ? (
        <section className="sellerRequestList">
          {requests.map((row) => (
            <article key={row.id}>
              <div className="sellerRequestThumb">
                {row.thumbnail_path ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={row.thumbnail_path}
                    alt={row.name}
                  />
                ) : (
                  <span>BD</span>
                )}
              </div>
              <div>
                <small>
                  {row.category?.name || "بدون دسته"}
                  {row.brand?.name ? ` · ${row.brand.name}` : ""}
                </small>
                <h3>{row.name}</h3>
                <p>
                  {row.approved_product
                    ? `کالای نهایی: ${row.approved_product.name}`
                    : row.admin_note || "در صف بررسی تیم کاتالوگ"}
                </p>
              </div>
              <em
                className={`statusBadge ${row.status === "rejected" ? "archived" : row.status === "pending" ? "draft" : ""}`}
              >
                {statusLabel[row.status] || row.status}
              </em>
            </article>
          ))}
          {!requests.length ? (
            <div className="emptyState">
              درخواستی برای کالای جدید ثبت نکرده‌اید.
            </div>
          ) : null}
        </section>
      ) : null}
      {message ? (
        <button type="button" className="toast" onClick={() => setMessage("")}>
          {message}
        </button>
      ) : null}
    </div>
  );
}
