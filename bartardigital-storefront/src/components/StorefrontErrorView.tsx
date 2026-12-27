"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SmartImage } from "@/components/SmartImage";

export function StorefrontErrorView({ code, title, description, retry, kind = "generic" }: { code:string; title:string; description:string; retry?:()=>void; kind?:"404"|"offline"|"server"|"generic" }) {
  return <section className={`container bdErrorPage finalErrorPage ${kind}`}>
    <div className="bdErrorVisual" aria-hidden="true">{kind === "404" ? <SmartImage src="/theme/img/404.webp" alt="" eager/> : kind === "offline" ? <svg width="120" height="100" viewBox="0 0 120 100"><path d="M18 40c24-23 60-23 84 0M31 54c16-15 42-15 58 0M48 69c7-6 17-6 24 0"/><path d="m20 17 80 66"/><circle cx="60" cy="82" r="4"/></svg> : <svg width="140" height="110" viewBox="0 0 140 110"><rect x="18" y="18" width="104" height="72" rx="14"/><path d="M42 47h56M42 61h33M40 91l-9 12M100 91l9 12"/><circle cx="103" cy="62" r="7"/></svg>}<strong>{code}</strong></div>
    <div className="bdErrorCopy"><small>برتر دیجیتال</small><h1>{title}</h1><p>{description}</p><div>{retry ? <button type="button" className="primary" onClick={retry}><Icon name="refresh"/>تلاش دوباره</button> : null}<Link className="secondary" href="/"><Icon name="home"/>صفحه اصلی</Link><Link className="ghostAction" href="/products">فروشگاه</Link></div></div>
  </section>;
}
