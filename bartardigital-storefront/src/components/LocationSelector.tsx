"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { iranProvinces, popularCities } from "@/data/iranLocations";
import { getStoredLocation, storeLocation, type StoreLocation } from "@/lib/location";

export function LocationSelector() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState<StoreLocation | null>(null);
  const [province, setProvince] = useState("تهران");
  const [query, setQuery] = useState("");

  useEffect(() => { const sync = () => { const stored = getStoredLocation(); if (stored) { setLocation(stored); setProvince(stored.province); } }; sync(); window.addEventListener("bd-location-change", sync); return () => window.removeEventListener("bd-location-change", sync); }, []);
  useEffect(() => {
    document.body.classList.toggle("locationModalOpen", open);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    if (open) window.addEventListener("keydown", onKey);
    return () => { document.body.classList.remove("locationModalOpen"); window.removeEventListener("keydown", onKey); };
  }, [open]);

  const activeProvince = iranProvinces.find((item) => item.name === province) ?? iranProvinces[0];
  const searchResults = useMemo(() => {
    const needle = query.trim(); if (!needle) return [];
    return iranProvinces.flatMap((item) => item.cities.filter((city) => city.includes(needle) || item.name.includes(needle)).map((city) => ({ province: item.name, city }))).slice(0, 24);
  }, [query]);
  const choose = (next: StoreLocation) => { storeLocation(next); setLocation(next); setProvince(next.province); setQuery(""); setOpen(false); window.setTimeout(() => router.refresh(), 0); };

  return <>
    <button type="button" className="btLocation locationTrigger" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
      <Icon name="pin"/><span><small>ارسال به</small><b>{location ? location.city : "انتخاب شهر"}</b></span><Icon className="locationChevron" name="chevron"/>
    </button>
    {open ? <div className="locationOverlay" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) setOpen(false); }}>
      <section className="locationModal" role="dialog" aria-modal="true" aria-label="انتخاب شهر">
        <header><div><Icon name="location"/><span><b>انتخاب شهر</b><small>برای نمایش زمان و روش دقیق ارسال، شهر خود را انتخاب کنید.</small></span></div><button type="button" onClick={() => setOpen(false)} aria-label="بستن"><Icon name="close"/></button></header>
        <div className="locationSearch"><Icon name="search"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجوی نام شهر یا استان" autoFocus/></div>
        {query ? <div className="locationResults">{searchResults.length ? searchResults.map((row) => <button type="button" key={`${row.province}-${row.city}`} onClick={() => choose(row)}><Icon name="pin"/><span><b>{row.city}</b><small>{row.province}</small></span><Icon name="arrow"/></button>) : <div className="locationEmpty">شهری با این نام پیدا نشد.</div>}</div> : <>
          <div className="popularCities"><span>شهرهای پرتکرار</span><div>{popularCities.map((row) => <button type="button" key={row.city} onClick={() => choose(row)}>{row.city}</button>)}</div></div>
          <div className="locationPicker"><aside>{iranProvinces.map((item) => <button type="button" className={item.name === activeProvince.name ? "active" : ""} key={item.name} onClick={() => setProvince(item.name)}>{item.name}<Icon name="arrow"/></button>)}</aside><main><h3>{activeProvince.name}</h3><div>{activeProvince.cities.map((city) => <button type="button" className={location?.city === city && location.province === activeProvince.name ? "active" : ""} key={city} onClick={() => choose({ province: activeProvince.name, city })}><span>{city}</span>{location?.city === city && location.province === activeProvince.name ? <Icon name="check"/> : <Icon name="arrow"/>}</button>)}</div></main></div>
        </>}
      </section>
    </div> : null}
  </>;
}
