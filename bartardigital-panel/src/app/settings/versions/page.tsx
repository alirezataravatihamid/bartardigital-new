"use client";

import { useEffect, useState } from "react";
import { appVersions, AppVersionRow, updateAppVersion } from "@/lib/api";

const appNames: Record<string, string> = { storefront: "فروشگاه", admin: "پنل مدیریت", seller: "پنل فروشنده" };
const platforms: Record<string, string> = { web: "وب", android: "اندروید", ios: "iOS" };

export default function VersionsPage() {
  const [rows, setRows] = useState<AppVersionRow[]>([]);
  const [toast, setToast] = useState("");
  const load = () => appVersions().then(setRows).catch((error) => setToast(error instanceof Error ? error.message : "نسخه‌ها دریافت نشدند."));
  useEffect(() => { void load(); }, []);
  function patch(id: string, changes: Partial<AppVersionRow>) { setRows((current) => current.map((row) => row.id === id ? { ...row, ...changes } : row)); }
  async function save(row: AppVersionRow) { try { const updated = await updateAppVersion(row.id, row); patch(row.id, updated); setToast("تنظیمات نسخه ذخیره شد."); } catch (error) { setToast(error instanceof Error ? error.message : "ذخیره انجام نشد."); } }

  return <div className="page wide"><div className="pageHead"><div><small>کنترل نسخه</small><h1>کنترل نسخه برنامه‌ها</h1><p>حداقل نسخه، اجبار به‌روزرسانی و حالت نگهداری برای وب و اپ‌ها.</p></div></div><section className="versionGrid">{rows.map((row) => <article className="panel versionCard" key={row.id}><div className="sectionTitleRow"><div><small>{platforms[row.platform] || row.platform}</small><h3>{appNames[row.app_name] || row.app_name}</h3></div><span className={`statusBadge ${row.maintenance ? "archived" : "published"}`}>{row.maintenance ? "نگهداری" : "فعال"}</span></div><div className="formGrid"><label>آخرین نسخه<input dir="ltr" value={row.latest_version} onChange={(event) => patch(row.id, { latest_version: event.target.value })} /></label><label>حداقل نسخه<input dir="ltr" value={row.minimum_version} onChange={(event) => patch(row.id, { minimum_version: event.target.value })} /></label><label className="span2">لینک فروشگاه<input dir="ltr" value={row.store_url || ""} onChange={(event) => patch(row.id, { store_url: event.target.value || null })} /></label><label className="span2">پیام کاربر<textarea rows={3} value={row.message || ""} onChange={(event) => patch(row.id, { message: event.target.value || null })} /></label></div><div className="versionChecks"><label className="checkLabel"><input type="checkbox" checked={row.force_update} onChange={(event) => patch(row.id, { force_update: event.target.checked })} /> به‌روزرسانی اجباری</label><label className="checkLabel"><input type="checkbox" checked={row.maintenance} onChange={(event) => patch(row.id, { maintenance: event.target.checked })} /> حالت نگهداری</label></div><button type="button" className="primary" onClick={() => save(row)}>ذخیره</button></article>)}{!rows.length ? <div className="emptyState">نسخه‌ای تعریف نشده است.</div> : null}</section>{toast ? <button type="button" className="toast" onClick={() => setToast("")}>{toast}</button> : null}</div>;
}
