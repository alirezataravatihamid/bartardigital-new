"use client";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { Icon } from "./Icon";
export function FooterNewsletter(){
  const [email,setEmail]=useState(""); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent){event.preventDefault();if(!email.trim())return;setBusy(true);setMessage("");try{const response=await api.newsletterSubscribe(email.trim());setMessage(response.message||"عضویت شما ثبت شد.");setEmail("");}catch{setMessage("ثبت ایمیل انجام نشد؛ دوباره تلاش کنید.");}finally{setBusy(false)}}
  return <form className="footerNewsletter" onSubmit={submit}><label htmlFor="footer-email">از تازه‌های برتر دیجیتال باخبر شوید</label><div><input id="footer-email" type="email" dir="ltr" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ایمیل شما" required/><button type="submit" disabled={busy}>{busy?"…":<><span>عضویت</span><Icon name="arrow"/></>}</button></div>{message?<small>{message}</small>:null}</form>
}
