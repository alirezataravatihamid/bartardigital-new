"use client";

import { useEffect, useMemo, useState } from "react";
import { adminSellerProductRequests, reviewSellerProductRequest, SellerProductRequestRow } from "@/lib/api";
import { Icon } from "@/components/Icon";

const labels: Record<string,string> = { pending:"در انتظار بررسی", approved:"بررسی‌شده", rejected:"رد شده" };

export default function SellerRequestsPage(){
  const [rows,setRows]=useState<SellerProductRequestRow[]>([]);
  const [status,setStatus]=useState("pending");
  const [selected,setSelected]=useState<SellerProductRequestRow|null>(null);
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  const load=()=>adminSellerProductRequests({status}).then(r=>setRows(r.data)).catch(e=>setMessage(e instanceof Error?e.message:"دریافت درخواست‌ها انجام نشد."));
  useEffect(()=>{void load()},[status]);
  const pendingCount=useMemo(()=>rows.filter(r=>r.status==="pending").length,[rows]);

  async function review(action:"approve"|"reject"){
    if(!selected)return;
    setBusy(true);setMessage("");
    try{
      await reviewSellerProductRequest(selected.id,action,note||undefined);
      setMessage(action==="approve"?"کالا ثبت شد و پیشنهاد فروشنده فعال شد.":"درخواست رد شد.");
      setSelected(null);setNote("");await load();
    }catch(e){setMessage(e instanceof Error?e.message:"ثبت نتیجه بررسی انجام نشد.")}finally{setBusy(false)}
  }

  return <div className="page sellerApprovalPage">
    <div className="pageHead"><div><small>کاتالوگ فروشندگان</small><h1>درخواست کالاهای فروشندگان</h1><p>کالاهای خارج از کاتالوگ را بررسی کنید؛ پس از ثبت، محصول و پیشنهاد فروشنده خودکار ساخته می‌شود.</p></div><div className="requestCounter"><b>{pendingCount.toLocaleString("fa-IR")}</b><span>در انتظار در این صفحه</span></div></div>
    <div className="filters sellerRequestFilters"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="pending">در انتظار بررسی</option><option value="approved">بررسی‌شده</option><option value="rejected">ردشده</option><option value="">همه</option></select></div>
    <div className="sellerApprovalLayout">
      <section className="sellerApprovalList">{rows.map(row=><button type="button" key={row.id} className={selected?.id===row.id?"active":""} onClick={()=>{setSelected(row);setNote(row.admin_note||"")}}><span className="sellerRequestThumb">{row.thumbnail_path?<img loading="lazy" decoding="async" src={row.thumbnail_path} alt={row.name}/>:"BD"}</span><span><small>{row.seller?.name||"فروشنده"} · {row.category?.name||"بدون دسته"}</small><b>{row.name}</b><em>{row.brand?.name||"بدون برند"} · {labels[row.status]||row.status}</em></span></button>)}{!rows.length?<div className="emptyState">درخواستی در این وضعیت وجود ندارد.</div>:null}</section>
      <section className="panel sellerApprovalDetail">{selected?<><div className="sectionTitleRow"><div><small>{selected.seller?.name||"فروشنده"}</small><h2>{selected.name}</h2></div><span className={`statusBadge ${selected.status}`}>{labels[selected.status]||selected.status}</span></div><div className="approvalFacts"><span><small>SKU</small><b>{selected.sku||"—"}</b></span><span><small>دسته</small><b>{selected.category?.name||"—"}</b></span><span><small>برند</small><b>{selected.brand?.name||"—"}</b></span><span><small>تنوع‌ها</small><b>{(selected.variants?.length||0).toLocaleString("fa-IR")}</b></span></div>{selected.thumbnail_path?<img loading="lazy" decoding="async" className="approvalHero" src={selected.thumbnail_path} alt={selected.name}/>:null}<label className="adminReviewNote">یادداشت مدیر<textarea rows={5} value={note} onChange={e=>setNote(e.target.value)} placeholder="دلیل رد یا توضیح داخلی برای فروشنده…"/></label>{selected.status==="pending"?<div className="approvalActions"><button type="button" className="primary" disabled={busy} onClick={()=>review("approve")}><Icon name="check"/> ثبت و ساخت کالا</button><button type="button" className="secondary dangerAction" disabled={busy} onClick={()=>review("reject")}>رد درخواست</button></div>:<p className="helperText">این درخواست قبلا بررسی شده است.</p>}</>:<div className="emptyState"><b>یک درخواست را انتخاب کنید.</b><span>جزئیات کالا و تصمیم ثبت/رد اینجا نمایش داده می‌شود.</span></div>}</section>
    </div>{message?<button type="button" className="toast" onClick={()=>setMessage("")}>{message}</button>:null}
  </div>
}
