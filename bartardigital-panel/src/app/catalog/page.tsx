"use client";

import { useRemoteData } from "@/lib/useRemoteData";

import Link from "next/link";
import { useState, useCallback } from "react";
import {
  brands,
  categories,
  deleteBrand,
  deleteCategory,
  type CatalogEntity,
} from "@/lib/api";

const emptyRemoteData: CatalogEntity[] = [];

export default function CatalogPage() {
  const [mode, setMode] = useState<"category" | "brand">("category");

  const [actionMessage, setMessage] = useState("");
  const {
    data: rows,
    loading,
    reload: load,
    error: requestError,
  } = useRemoteData<CatalogEntity[]>(
    useCallback(() => (mode === "category" ? categories() : brands()), [mode]),
    emptyRemoteData,
    "دریافت کاتالوگ انجام نشد.",
    0,
  );
  const message = actionMessage || requestError;
  async function remove(row: CatalogEntity) {
    if (
      !confirm(
        `${mode === "category" ? "دسته" : "برند"} «${row.name}» حذف شود؟`,
      )
    )
      return;
    try {
      if (mode === "category") await deleteCategory(row.id);
      else await deleteBrand(row.id);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حذف انجام نشد.");
    }
  }
  const base = mode === "category" ? "/catalog/categories" : "/catalog/brands";
  return (
    <div className="page">
      <div className="pageHead">
        <div>
          <small>ساختار کاتالوگ و سئو</small>
          <h1>دسته‌بندی‌ها و برندها</h1>
          <p>
            هر مورد یک صفحه فرود اختصاصی با محتوا، پرسش‌های متداول، فیلتر،
            اسکیما و تحلیل سئو دارد.
          </p>
        </div>
        <Link className="primary" href={`${base}/new`}>
          افزودن {mode === "category" ? "دسته" : "برند"}
        </Link>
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
      <div className="tabs catalogTabs">
        <button
          type="button"
          className={mode === "category" ? "active" : ""}
          onClick={() => setMode("category")}
        >
          دسته‌بندی‌ها
        </button>
        <button
          type="button"
          className={mode === "brand" ? "active" : ""}
          onClick={() => setMode("brand")}
        >
          برندها
        </button>
      </div>
      <section className="table">
        <div className="tr taxonomyTr th">
          <span>نام و تصویر</span>
          <span>نامک</span>
          <span>محتوا و سئو</span>
          <span>محصولات</span>
          <span>عملیات</span>
        </div>
        {loading
          ? Array.from({ length: 5 }).map((_, index) => (
              <div className="tr taxonomyTr tableSkeleton" key={index}>
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            ))
          : rows.map((row) => (
              <div className="tr taxonomyTr" key={row.id}>
                <span className="taxonomyName">
                  {row.image_path || row.logo_path ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={row.image_path || row.logo_path || ""}
                      alt={row.name}
                    />
                  ) : (
                    <i>{row.name.slice(0, 1)}</i>
                  )}
                  <span>
                    <b>{row.name}</b>
                    <small>
                      {row.parent?.name
                        ? `زیرمجموعه ${row.parent.name}`
                        : row.description || "بدون توضیح"}
                    </small>
                  </span>
                </span>
                <code>{row.slug}</code>
                <span>
                  <b>{row.seo?.focus_keyphrase || "عبارت کلیدی تعیین نشده"}</b>
                  <small>
                    {row.seo_content_top ||
                    row.seo_content ||
                    row.seo_content_bottom
                      ? "محتوای فرود دارد"
                      : "محتوای فرود خالی"}{" "}
                    · {(row.seo_faq || []).length.toLocaleString("fa-IR")}{" "}
                    پرسش‌های متداول
                  </small>
                </span>
                <span>
                  <strong>
                    {(row.products_count || 0).toLocaleString("fa-IR")}
                  </strong>
                  <small>{row.is_active ? "فعال" : "غیرفعال"}</small>
                </span>
                <span className="rowActions">
                  <Link className="rowAction" href={`${base}/${row.id}/edit`}>
                    ویرایش کامل
                  </Link>
                  <button
                    type="button"
                    className="rowAction dangerAction"
                    onClick={() => void remove(row)}
                  >
                    حذف
                  </button>
                </span>
              </div>
            ))}
        {!loading && !rows.length ? (
          <div className="emptyState">
            <b>ساختار کاتالوگ خالی است</b>
            <p>
              اولین {mode === "category" ? "دسته" : "برند"} را همراه با SEO
              اختصاصی بسازید.
            </p>
            <Link className="primary" href={`${base}/new`}>
              افزودن
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
