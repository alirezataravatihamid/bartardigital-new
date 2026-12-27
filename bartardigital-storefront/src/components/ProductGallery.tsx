"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SmartImage } from "./SmartImage";
import { Icon } from "./Icon";

export function ProductGallery({ images, name, videos = [] }: { images: string[]; name: string; videos?: string[] }) {
  const cleanImages = useMemo(() => [...new Set(images.filter(Boolean))], [images]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const touchStart = useRef<number | null>(null);
  const selected = cleanImages[index] || "";

  const go = useCallback((next: number) => {
    if (!cleanImages.length) return;
    setIndex((next + cleanImages.length) % cleanImages.length);
  }, [cleanImages.length]);

  useEffect(() => {
    const onVariantImage = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (!next) return;
      const found = cleanImages.indexOf(next);
      if (found >= 0) setIndex(found);
    };
    window.addEventListener("bd:variant-image", onVariantImage);
    return () => window.removeEventListener("bd:variant-image", onVariantImage);
  }, [cleanImages]);

  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowLeft") go(index + 1);
      if (event.key === "ArrowRight") go(index - 1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); };
  }, [open, index, go]);

  const swipeStart = (clientX: number) => { touchStart.current = clientX; };
  const swipeEnd = (clientX: number) => {
    if (touchStart.current == null) return;
    const delta = clientX - touchStart.current;
    if (Math.abs(delta) > 45) go(index + (delta < 0 ? 1 : -1));
    touchStart.current = null;
  };

  return <div className="proGallery finalProductGallery">
    <div className="galleryTools">
      <button type="button" aria-label="اشتراک‌گذاری محصول" onClick={() => navigator.share?.({ title: name, url: location.href })}><Icon name="share"/></button>
      <button type="button" aria-label="نمایش تمام صفحه" onClick={() => selected && setOpen(true)}><Icon name="zoom"/></button>
    </div>
    <div className="galleryStage" onTouchStart={(event) => swipeStart(event.touches[0]?.clientX || 0)} onTouchEnd={(event) => swipeEnd(event.changedTouches[0]?.clientX || 0)}>
      <button className="proMainImage" type="button" onClick={() => selected && setOpen(true)} aria-label="بزرگنمایی تصویر محصول"><SmartImage src={selected} alt={name} eager/></button>
      {cleanImages.length > 1 ? <><button type="button" className="galleryArrow galleryPrev" aria-label="تصویر قبلی" onClick={() => go(index - 1)}><Icon name="arrowRight"/></button><button type="button" className="galleryArrow galleryNext" aria-label="تصویر بعدی" onClick={() => go(index + 1)}><Icon name="arrowLeft"/></button><span className="galleryCounter">{(index + 1).toLocaleString("fa-IR")} / {cleanImages.length.toLocaleString("fa-IR")}</span></> : null}
    </div>
    <div className="proThumbs" aria-label="تصاویر محصول">{cleanImages.slice(0, 10).map((image, imageIndex) => <button type="button" key={`${image}-${imageIndex}`} className={index === imageIndex ? "active" : ""} onClick={() => setIndex(imageIndex)} aria-label={`تصویر ${(imageIndex + 1).toLocaleString("fa-IR")}`}><SmartImage src={image} alt={`${name} - تصویر ${(imageIndex + 1).toLocaleString("fa-IR")}`}/>{imageIndex === 9 && cleanImages.length > 10 ? <em>+{(cleanImages.length - 10).toLocaleString("fa-IR")}</em> : null}</button>)}{videos.map((url) => <a href={url} target="_blank" rel="noreferrer" key={url} aria-label="مشاهده ویدیو محصول"><Icon name="play"/><small>ویدیو</small></a>)}</div>
    {open ? <div className="galleryLightbox finalGalleryLightbox" role="dialog" aria-modal="true" aria-label="گالری محصول">
      <header><strong>{name}</strong><span>{(index + 1).toLocaleString("fa-IR")} از {cleanImages.length.toLocaleString("fa-IR")}</span><button type="button" className="lightboxClose" aria-label="بستن" onClick={() => setOpen(false)}><Icon name="close"/></button></header>
      <div className="lightboxStage" onTouchStart={(event) => swipeStart(event.touches[0]?.clientX || 0)} onTouchEnd={(event) => swipeEnd(event.changedTouches[0]?.clientX || 0)}><button type="button" className="galleryArrow galleryPrev" onClick={() => go(index - 1)} aria-label="قبلی"><Icon name="arrowRight"/></button><SmartImage src={selected} alt={name} eager/><button type="button" className="galleryArrow galleryNext" onClick={() => go(index + 1)} aria-label="بعدی"><Icon name="arrowLeft"/></button></div>
      <footer>{cleanImages.map((image, imageIndex) => <button type="button" key={image} className={index === imageIndex ? "active" : ""} onClick={() => setIndex(imageIndex)}><SmartImage src={image} alt=""/></button>)}</footer>
    </div> : null}
  </div>;
}
