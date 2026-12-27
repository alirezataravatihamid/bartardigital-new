"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { MoneyInput } from "@/components/MoneyInput";
import { PersianDateTimePicker } from "@/components/PersianDateTimePicker";
import {
  ApiValidationError,
  adminProducts,
  brands,
  categories,
  coupons,
  createCoupon,
  createCustomerGroup,
  customerGroups,
  customers,
  deleteCoupon,
  deleteCustomerGroup,
  sellers,
  updateCoupon,
  updateCustomerGroup,
  type CatalogEntity,
  type CouponConditions,
  type CouponRow,
  type CustomerGroupRow,
  type CustomerRow,
  type ProductRow,
  type SellerRow,
} from "@/lib/api";

type Tab = "campaigns" | "groups";
type SelectRow = { id: string; name: string; meta?: string };

const baseConditions: CouponConditions = {
  user_ids: [],
  role_ids: [],
  customer_group_ids: [],
  product_ids: [],
  category_ids: [],
  brand_ids: [],
  seller_ids: [],
  exclude_product_ids: [],
  exclude_category_ids: [],
  exclude_brand_ids: [],
  exclude_seller_ids: [],
  required_product_ids: [],
  required_product_quantities: {},
  required_category_ids: [],
  discount_product_ids: [],
  first_order_only: false,
};
const empty: Partial<CouponRow> = {
  code: "",
  name: "",
  public_label: "",
  type: "percent",
  scope: "cart",
  application_mode: "code",
  priority: 100,
  is_stackable: false,
  show_in_storefront: true,
  amount: 0,
  minimum_amount: 0,
  maximum_amount: null,
  minimum_items: 0,
  maximum_discount: null,
  usage_limit: null,
  usage_limit_per_user: 1,
  is_active: true,
  conditions: baseConditions,
};
const fa = (value?: number | null) =>
  new Intl.NumberFormat("fa-IR").format(value || 0);
const toman = (value?: number | null) => `${fa(value)} تومان`;

function MultiSelect({
  title,
  hint,
  rows,
  value,
  onChange,
  searchable = true,
}: {
  title: string;
  hint: string;
  rows: SelectRow[];
  value: string[];
  onChange: (ids: string[]) => void;
  searchable?: boolean;
}) {
  const [q, setQ] = useState("");
  const visible = useMemo(
    () =>
      rows
        .filter(
          (row) =>
            !q ||
            `${row.name} ${row.meta || ""}`
              .toLowerCase()
              .includes(q.toLowerCase()),
        )
        .slice(0, 150),
    [rows, q],
  );
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id],
    );
  return (
    <section className="promotionSelect">
      <header>
        <div>
          <h3>{title}</h3>
          <p>{hint}</p>
        </div>
        <b>{value.length.toLocaleString("fa-IR")} انتخاب</b>
      </header>
      {searchable && rows.length > 8 ? (
        <input
          className="promotionSearch"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جست‌وجو…"
        />
      ) : null}
      <div className="checkList scrollList">
        {visible.map((row) => (
          <label key={row.id}>
            <input
              type="checkbox"
              checked={value.includes(row.id)}
              onChange={() => toggle(row.id)}
            />
            <span>
              <b>{row.name}</b>
              {row.meta ? <small>{row.meta}</small> : null}
            </span>
          </label>
        ))}
        {!visible.length ? (
          <div className="emptyState mini">موردی پیدا نشد.</div>
        ) : null}
      </div>
    </section>
  );
}

export default function CouponsPage() {
  const [tab, setTab] = useState<Tab>("campaigns");
  const [rows, setRows] = useState<CouponRow[]>([]);
  const [form, setForm] = useState<Partial<CouponRow>>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [customerRows, setCustomerRows] = useState<CustomerRow[]>([]);
  const [categoryRows, setCategoryRows] = useState<CatalogEntity[]>([]);
  const [brandRows, setBrandRows] = useState<CatalogEntity[]>([]);
  const [sellerRows, setSellerRows] = useState<SellerRow[]>([]);
  const [productRows, setProductRows] = useState<ProductRow[]>([]);
  const [groups, setGroups] = useState<CustomerGroupRow[]>([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupEditing, setGroupEditing] = useState<CustomerGroupRow | null>(
    null,
  );
  const [groupDraft, setGroupDraft] = useState<Partial<CustomerGroupRow>>({
    name: "",
    description: "",
    is_active: true,
    user_ids: [],
  });

  const load = () =>
    Promise.all([
      coupons(),
      customers({ per_page: 200 }),
      categories(),
      brands(),
      sellers(""),
      adminProducts({ per_page: 150 }),
      customerGroups(),
    ])
      .then(
        ([
          couponData,
          customerData,
          cats,
          brandData,
          sellerData,
          productData,
          groupData,
        ]) => {
          setRows(couponData.data || []);
          setCustomerRows(customerData.data || []);
          setCategoryRows(cats || []);
          setBrandRows(brandData || []);
          setSellerRows(sellerData.data || []);
          setProductRows(productData.data || []);
          setGroups(groupData || []);
        },
      )
      .catch((e: unknown) =>
        setMessage(
          e instanceof Error ? e.message : "دریافت اطلاعات انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);

  const conditions = useMemo<CouponConditions>(
    () => ({ ...baseConditions, ...(form.conditions || {}) }),
    [form.conditions],
  );
  const patchConditions = (next: Partial<CouponConditions>) =>
    setForm((current) => ({
      ...current,
      conditions: { ...conditions, ...next },
    }));
  const fieldError = (name: string) => errors[name]?.[0];

  function start(row?: CouponRow) {
    setEditing(row?.id || null);
    setForm(
      row
        ? {
            ...row,
            conditions: { ...baseConditions, ...(row.conditions || {}) },
          }
        : { ...empty, conditions: { ...baseConditions } },
    );
    setErrors({});
    setOpen(true);
    setTab("campaigns");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    try {
      const payload = { ...form, code: (form.code || "").trim().toUpperCase() };
      editing
        ? await updateCoupon(editing, payload)
        : await createCoupon(payload);
      await load();
      setOpen(false);
      setMessage("کمپین تخفیف ذخیره شد.");
    } catch (error) {
      if (error instanceof ApiValidationError) setErrors(error.errors || {});
      setMessage(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }

  async function remove(row: CouponRow) {
    if (!confirm(`کمپین ${row.name} حذف شود؟`)) return;
    await deleteCoupon(row.id);
    await load();
  }

  function startGroup(row?: CustomerGroupRow) {
    setGroupEditing(row || null);
    setGroupDraft(
      row
        ? { ...row, user_ids: row.user_ids || [] }
        : { name: "", description: "", is_active: true, user_ids: [] },
    );
    setGroupOpen(true);
  }
  async function saveGroup(e: FormEvent) {
    e.preventDefault();
    try {
      groupEditing
        ? await updateCustomerGroup(groupEditing.id, groupDraft)
        : await createCustomerGroup(groupDraft);
      await load();
      setGroupOpen(false);
      setMessage("گروه مشتری ذخیره شد.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "ذخیره گروه انجام نشد.");
    }
  }
  async function removeGroup(row: CustomerGroupRow) {
    if (!confirm(`گروه ${row.name} حذف شود؟`)) return;
    await deleteCustomerGroup(row.id);
    await load();
  }

  const customersForSelect: SelectRow[] = customerRows.map((row) => ({
    id: row.id,
    name: row.name,
    meta: row.mobile || row.email || "بدون اطلاعات تماس",
  }));
  const productsForSelect: SelectRow[] = productRows.map((row) => ({
    id: row.id,
    name: row.name,
    meta: row.sku || row.category?.name || "کالا",
  }));
  const categoriesForSelect: SelectRow[] = categoryRows.map((row) => ({
    id: row.id,
    name: row.name,
    meta: row.slug,
  }));
  const brandsForSelect: SelectRow[] = brandRows.map((row) => ({
    id: row.id,
    name: row.name,
    meta: row.slug,
  }));
  const sellersForSelect: SelectRow[] = sellerRows.map((row) => ({
    id: row.id,
    name: row.name,
    meta: `${Number(row.commission_rate || 0).toLocaleString("fa-IR")}٪ کمیسیون`,
  }));
  const groupsForSelect: SelectRow[] = groups.map((row) => ({
    id: row.id,
    name: row.name,
    meta: `${(row.users_count || 0).toLocaleString("fa-IR")} مشتری`,
  }));

  return (
    <div className="page promotionPage">
      <div className="pageHead">
        <div>
          <small>موتور تخفیف</small>
          <h1>تخفیف و پروموشن</h1>
          <p>
            کمپین‌های حرفه‌ای سبد خرید، گروه مشتری و پیشنهاد خرید ترکیبی در یک
            موتور واحد.
          </p>
        </div>
        <div className="pageHeadActions">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setTab("groups");
              startGroup();
            }}
          >
            گروه مشتری
          </button>
          <button type="button" className="primary" onClick={() => start()}>
            کمپین جدید
          </button>
        </div>
      </div>
      <div className="segmentedTabs">
        <button
          type="button"
          className={tab === "campaigns" ? "active" : ""}
          onClick={() => setTab("campaigns")}
        >
          کمپین‌ها <b>{rows.length.toLocaleString("fa-IR")}</b>
        </button>
        <button
          type="button"
          className={tab === "groups" ? "active" : ""}
          onClick={() => setTab("groups")}
        >
          گروه‌های مشتری <b>{groups.length.toLocaleString("fa-IR")}</b>
        </button>
      </div>
      {message ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => setMessage("")}
        >
          {message}
        </button>
      ) : null}

      {tab === "campaigns" ? (
        <>
          {open ? (
            <form
              className="editorSection inlineCrudForm promotionEditor"
              onSubmit={save}
              noValidate
            >
              <header>
                <div>
                  <small>ساخت کمپین</small>
                  <h2>{editing ? "ویرایش کمپین" : "ساخت کمپین جدید"}</h2>
                  <p>
                    نوع پاداش، مخاطب، کالاهای مشمول و شروط فعال‌سازی را مستقل
                    تنظیم کنید.
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setOpen(false)}
                >
                  بستن
                </button>
              </header>
              <div className="promotionBuilderGrid">
                <section className="promotionCard">
                  <h3>۱. هویت کمپین</h3>
                  <div className="formGrid three">
                    <label>
                      کد
                      <input
                        className={fieldError("code") ? "is-invalid" : ""}
                        dir="ltr"
                        value={form.code || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                      />
                      {fieldError("code") ? (
                        <span className="invalid-feedback">
                          {fieldError("code")}
                        </span>
                      ) : null}
                    </label>
                    <label>
                      نام داخلی
                      <input
                        value={form.name || ""}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      متن نمایشی
                      <input
                        value={form.public_label || ""}
                        onChange={(e) =>
                          setForm({ ...form, public_label: e.target.value })
                        }
                        placeholder="دو کالا را با هم بخر، کمتر پرداخت کن"
                      />
                    </label>
                    <label>
                      نحوه اعمال
                      <select
                        value={form.application_mode || "code"}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            application_mode: e.target
                              .value as CouponRow["application_mode"],
                          })
                        }
                      >
                        <option value="code">با وارد کردن کد</option>
                        <option value="automatic">خودکار روی سبد</option>
                      </select>
                    </label>
                    <label>
                      اولویت
                      <input
                        type="number"
                        min="1"
                        value={form.priority || 100}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            priority: Number(e.target.value) || 100,
                          })
                        }
                      />
                    </label>
                    <label>
                      دامنه تخفیف
                      <select
                        value={form.scope || "cart"}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            scope: e.target.value as CouponRow["scope"],
                          })
                        }
                      >
                        <option value="cart">کل سبد خرید</option>
                        <option value="eligible_items">
                          فقط کالاهای مشمول
                        </option>
                        <option value="bundle">خرید ترکیبی / Bundle</option>
                      </select>
                    </label>
                  </div>
                </section>

                <section className="promotionCard">
                  <h3>۲. پاداش و محدوده سبد</h3>
                  <div className="formGrid three">
                    <label>
                      نوع تخفیف
                      <select
                        value={form.type || "percent"}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            type: e.target.value as CouponRow["type"],
                          })
                        }
                      >
                        <option value="percent">درصدی</option>
                        <option value="fixed">مبلغ ثابت تخفیف</option>
                        <option value="fixed_total">
                          مبلغ نهایی بخش مشمول
                        </option>
                      </select>
                    </label>
                    {form.type === "percent" ? (
                      <label>
                        درصد
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={form.amount || 0}
                          onChange={(e) =>
                            setForm({ ...form, amount: Number(e.target.value) })
                          }
                        />
                      </label>
                    ) : (
                      <label>
                        {form.type === "fixed_total"
                          ? "مبلغ نهایی"
                          : "مبلغ تخفیف"}
                        <MoneyInput
                          value={form.amount}
                          onValueChange={(value) =>
                            setForm({ ...form, amount: value || 0 })
                          }
                        />
                      </label>
                    )}
                    <label>
                      سقف تخفیف
                      <MoneyInput
                        value={form.maximum_discount}
                        onValueChange={(value) =>
                          setForm({ ...form, maximum_discount: value })
                        }
                      />
                    </label>
                    <label>
                      حداقل مبلغ سبد
                      <MoneyInput
                        value={form.minimum_amount}
                        onValueChange={(value) =>
                          setForm({ ...form, minimum_amount: value || 0 })
                        }
                      />
                    </label>
                    <label>
                      حداکثر مبلغ سبد
                      <MoneyInput
                        value={form.maximum_amount}
                        onValueChange={(value) =>
                          setForm({ ...form, maximum_amount: value })
                        }
                      />
                    </label>
                    <label>
                      حداقل تعداد کالا
                      <input
                        type="number"
                        min="0"
                        value={form.minimum_items || 0}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            minimum_items: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </label>
                  </div>
                </section>

                <section className="promotionCard">
                  <h3>۳. ظرفیت و زمان</h3>
                  <div className="formGrid three">
                    <label>
                      استفاده کل
                      <input
                        type="number"
                        min="1"
                        value={form.usage_limit || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            usage_limit: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                      />
                    </label>
                    <label>
                      استفاده هر کاربر
                      <input
                        type="number"
                        min="1"
                        value={form.usage_limit_per_user || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            usage_limit_per_user: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                      />
                    </label>
                    <label>
                      شروع
                      <PersianDateTimePicker
                        value={form.starts_at?.slice(0, 16) || ""}
                        onChange={(value) =>
                          setForm({ ...form, starts_at: value || null })
                        }
                      />
                    </label>
                    <label>
                      انقضا
                      <PersianDateTimePicker
                        value={form.expires_at?.slice(0, 16) || ""}
                        onChange={(value) =>
                          setForm({ ...form, expires_at: value || null })
                        }
                      />
                    </label>
                    <label className="switchRow">
                      <input
                        type="checkbox"
                        checked={Boolean(form.is_active)}
                        onChange={(e) =>
                          setForm({ ...form, is_active: e.target.checked })
                        }
                      />
                      <span>
                        <b>فعال</b>
                        <small>قابل استفاده در فروشگاه</small>
                      </span>
                    </label>
                    <label className="switchRow">
                      <input
                        type="checkbox"
                        checked={Boolean(form.show_in_storefront)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            show_in_storefront: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>نمایش پیشنهاد</b>
                        <small>برای پیام‌های تشویقی سبد</small>
                      </span>
                    </label>
                    <label className="switchRow">
                      <input
                        type="checkbox"
                        checked={Boolean(form.is_stackable)}
                        onChange={(e) =>
                          setForm({ ...form, is_stackable: e.target.checked })
                        }
                      />
                      <span>
                        <b>قابل ترکیب</b>
                        <small>همراه کمپین‌های Stackable</small>
                      </span>
                    </label>
                    <label className="switchRow">
                      <input
                        type="checkbox"
                        checked={Boolean(conditions.first_order_only)}
                        onChange={(e) =>
                          patchConditions({
                            first_order_only: e.target.checked,
                          })
                        }
                      />
                      <span>
                        <b>فقط اولین خرید</b>
                        <small>مخصوص جذب مشتری جدید</small>
                      </span>
                    </label>
                  </div>
                </section>
              </div>

              <div className="promotionSelectors">
                <MultiSelect
                  title="گروه‌های مشتری"
                  hint="برای کد تخفیف گروهی؛ خالی یعنی بدون محدودیت گروه."
                  rows={groupsForSelect}
                  value={conditions.customer_group_ids || []}
                  onChange={(ids) =>
                    patchConditions({ customer_group_ids: ids })
                  }
                />
                <MultiSelect
                  title="مشتریان خاص"
                  hint="برای کمپین شخصی‌سازی‌شده روی حساب‌های مشخص."
                  rows={customersForSelect}
                  value={conditions.user_ids || []}
                  onChange={(ids) => patchConditions({ user_ids: ids })}
                />
                <MultiSelect
                  title="دسته‌های مشمول"
                  hint="در حالت کالاهای مشمول، تخفیف فقط روی این دسته‌ها محاسبه می‌شود."
                  rows={categoriesForSelect}
                  value={conditions.category_ids || []}
                  onChange={(ids) => patchConditions({ category_ids: ids })}
                />
                <MultiSelect
                  title="برندهای مشمول"
                  hint="برای کمپین‌های برندمحور."
                  rows={brandsForSelect}
                  value={conditions.brand_ids || []}
                  onChange={(ids) => patchConditions({ brand_ids: ids })}
                />
                <MultiSelect
                  title="فروشندگان مشمول"
                  hint="مناسب کمپین مشترک با فروشنده یا Marketplace."
                  rows={sellersForSelect}
                  value={conditions.seller_ids || []}
                  onChange={(ids) => patchConditions({ seller_ids: ids })}
                />
                <MultiSelect
                  title="کالاهای مشمول"
                  hint="اگر انتخاب شود، پایه تخفیف به این محصولات محدود می‌شود."
                  rows={productsForSelect}
                  value={conditions.product_ids || []}
                  onChange={(ids) => patchConditions({ product_ids: ids })}
                />
                {form.scope === "bundle" ? (
                  <>
                    <MultiSelect
                      title="کالاهای الزامی Bundle"
                      hint="همه این کالاها باید در سبد باشند تا تخفیف فعال شود."
                      rows={productsForSelect}
                      value={conditions.required_product_ids || []}
                      onChange={(ids) =>
                        patchConditions({
                          required_product_ids: ids,
                          required_product_quantities: Object.fromEntries(
                            Object.entries(
                              conditions.required_product_quantities || {},
                            ).filter(([id]) => ids.includes(id)),
                          ),
                        })
                      }
                    />
                    {(conditions.required_product_ids || []).length ? (
                      <section className="bundleQuantityEditor">
                        <header>
                          <div>
                            <h3>تعداد لازم برای فعال‌سازی</h3>
                            <p>تعداد موردنیاز هر کالا را مشخص کنید.</p>
                          </div>
                        </header>
                        <div>
                          {(conditions.required_product_ids || []).map((id) => {
                            const product = productRows.find(
                              (row) => row.id === id,
                            );
                            return (
                              <label key={id}>
                                <span>{product?.name || id}</span>
                                <input
                                  type="number"
                                  min="1"
                                  max="10000"
                                  value={
                                    conditions.required_product_quantities?.[
                                      id
                                    ] || 1
                                  }
                                  onChange={(e) =>
                                    patchConditions({
                                      required_product_quantities: {
                                        ...(conditions.required_product_quantities ||
                                          {}),
                                        [id]: Math.max(
                                          1,
                                          Number(e.target.value) || 1,
                                        ),
                                      },
                                    })
                                  }
                                />
                              </label>
                            );
                          })}
                        </div>
                      </section>
                    ) : null}
                    <MultiSelect
                      title="کالاهایی که تخفیف می‌گیرند"
                      hint="در خرید ترکیبی می‌توانید فقط کالای مکمل را تخفیف دهید؛ خالی یعنی روی Bundle."
                      rows={productsForSelect}
                      value={conditions.discount_product_ids || []}
                      onChange={(ids) =>
                        patchConditions({ discount_product_ids: ids })
                      }
                    />
                  </>
                ) : null}
              </div>
              <div className="promotionFooter">
                <div>
                  <b>خلاصه کمپین</b>
                  <span>
                    {form.scope === "bundle"
                      ? "خرید ترکیبی"
                      : form.scope === "eligible_items"
                        ? "کالاهای مشمول"
                        : "سبد خرید"}{" "}
                    ·{" "}
                    {form.type === "percent"
                      ? `${fa(form.amount)}٪`
                      : form.type === "fixed_total"
                        ? `مبلغ نهایی ${toman(form.amount)}`
                        : `${toman(form.amount)} تخفیف`}
                  </span>
                </div>
                <button className="primary" type="submit">
                  ذخیره کمپین
                </button>
              </div>
            </form>
          ) : null}

          <section className="promotionCampaignGrid">
            {rows.map((row) => (
              <article key={row.id} className="promotionCampaignCard">
                <header>
                  <div>
                    <code>{row.code}</code>
                    <em
                      className={`statusBadge ${row.is_active ? "" : "archived"}`}
                    >
                      {row.is_active ? "فعال" : "غیرفعال"}
                    </em>
                  </div>
                  <span>
                    {row.application_mode === "automatic" ? "خودکار" : "کددار"}
                  </span>
                </header>
                <h3>{row.name}</h3>
                <p>
                  {row.public_label ||
                    (row.scope === "bundle"
                      ? "پیشنهاد خرید ترکیبی"
                      : "تخفیف فروشگاه")}
                </p>
                <div className="promotionMetric">
                  <strong>
                    {row.type === "percent"
                      ? `${fa(row.amount)}٪`
                      : row.type === "fixed_total"
                        ? toman(row.amount)
                        : `− ${toman(row.amount)}`}
                  </strong>
                  <small>
                    {row.scope === "bundle"
                      ? "Bundle"
                      : row.scope === "eligible_items"
                        ? "کالاهای مشمول"
                        : "کل سبد"}
                  </small>
                </div>
                <div className="promotionMeta">
                  <span>
                    حداقل خرید <b>{toman(row.minimum_amount)}</b>
                  </span>
                  <span>
                    استفاده{" "}
                    <b>
                      {fa(row.used_count)} /{" "}
                      {row.usage_limit ? fa(row.usage_limit) : "∞"}
                    </b>
                  </span>
                  <span>
                    مخاطب{" "}
                    <b>
                      {row.conditions?.customer_group_ids?.length
                        ? `${row.conditions.customer_group_ids.length.toLocaleString("fa-IR")} گروه`
                        : row.conditions?.user_ids?.length
                          ? `${row.conditions.user_ids.length.toLocaleString("fa-IR")} کاربر`
                          : "عمومی"}
                    </b>
                  </span>
                </div>
                <footer>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => start(row)}
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="rowAction dangerAction"
                    onClick={() => void remove(row)}
                  >
                    حذف
                  </button>
                </footer>
              </article>
            ))}
            {!rows.length ? (
              <div className="panel emptyState">
                هنوز کمپینی ساخته نشده است.
              </div>
            ) : null}
          </section>
        </>
      ) : (
        <>
          {groupOpen ? (
            <form
              className="editorSection inlineCrudForm groupEditor"
              onSubmit={saveGroup}
            >
              <header>
                <div>
                  <small>گروه مشتری</small>
                  <h2>
                    {groupEditing ? "ویرایش گروه مشتری" : "گروه مشتری جدید"}
                  </h2>
                  <p>گروه‌های بازاریابی مستقل از نقش‌های امنیتی هستند.</p>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setGroupOpen(false)}
                >
                  بستن
                </button>
              </header>
              <div className="formGrid">
                <label>
                  نام گروه
                  <input
                    value={groupDraft.name || ""}
                    onChange={(e) =>
                      setGroupDraft({ ...groupDraft, name: e.target.value })
                    }
                    placeholder="مشتریان VIP"
                  />
                </label>
                <label>
                  توضیح
                  <input
                    value={groupDraft.description || ""}
                    onChange={(e) =>
                      setGroupDraft({
                        ...groupDraft,
                        description: e.target.value,
                      })
                    }
                    placeholder="مشتریان با ارزش خرید بالا"
                  />
                </label>
                <label className="switchRow">
                  <input
                    type="checkbox"
                    checked={Boolean(groupDraft.is_active)}
                    onChange={(e) =>
                      setGroupDraft({
                        ...groupDraft,
                        is_active: e.target.checked,
                      })
                    }
                  />
                  <span>
                    <b>فعال</b>
                    <small>قابل استفاده در کمپین‌ها</small>
                  </span>
                </label>
              </div>
              <MultiSelect
                title="اعضای گروه"
                hint="مشتریانی که باید عضو این Segment باشند."
                rows={customersForSelect}
                value={groupDraft.user_ids || []}
                onChange={(ids) =>
                  setGroupDraft({ ...groupDraft, user_ids: ids })
                }
              />
              <button className="primary" type="submit">
                ذخیره گروه
              </button>
            </form>
          ) : null}
          <section className="customerGroupGrid">
            {groups.map((group) => (
              <article className="panel customerGroupCard" key={group.id}>
                <div>
                  <span className="segmentIcon">◎</span>
                  <div>
                    <h3>{group.name}</h3>
                    <p>{group.description || "گروه بازاریابی مشتریان"}</p>
                  </div>
                </div>
                <strong>
                  {(group.users_count || 0).toLocaleString("fa-IR")} مشتری
                </strong>
                <footer>
                  <em
                    className={`statusBadge ${group.is_active ? "" : "archived"}`}
                  >
                    {group.is_active ? "فعال" : "غیرفعال"}
                  </em>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => startGroup(group)}
                  >
                    مدیریت اعضا
                  </button>
                  <button
                    type="button"
                    className="rowAction dangerAction"
                    onClick={() => void removeGroup(group)}
                  >
                    حذف
                  </button>
                </footer>
              </article>
            ))}
            {!groups.length ? (
              <div className="panel emptyState">
                گروه مشتری ندارید. برای تخفیف گروهی یک Segment بسازید.
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
