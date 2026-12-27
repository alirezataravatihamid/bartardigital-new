"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useStoredValue, writeStoredValue } from "@/lib/storage";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icon";
export function ArticleToolbar({
  title,
  slug,
  initialLikes = 0,
}: {
  title: string;
  slug: string;
  initialLikes?: number;
}) {
  const pathname = usePathname();
  const saved = useStoredValue(`bd-article:${pathname}`) === "1";
  const liked = useStoredValue(`bd-liked:${slug}`) === "1";
  const [copied, setCopied] = useState(false),
    [likes, setLikes] = useState(initialLikes),
    [busy, setBusy] = useState(false);
  const share = async () => {
    if (navigator.share) {
      await navigator
        .share({ title, url: window.location.href })
        .catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const toggleSave = () => {
    const next = !saved;
    writeStoredValue(`bd-article:${pathname}`, next ? "1" : "");
  };
  const toggleLike = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await api.togglePostLike(slug);
      setLikes(result.likes_count);
      writeStoredValue(`bd-liked:${slug}`, result.liked ? "1" : "");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="articleToolbar" aria-label="ابزارهای مقاله">
      <button
        type="button"
        className={liked ? "active liked" : ""}
        disabled={busy}
        onClick={() => void toggleLike()}
      >
        <Icon name="heart" />
        {likes.toLocaleString("fa-IR")}
      </button>
      <button type="button" onClick={() => void share()}>
        {copied ? <Icon name="check" /> : <Icon name="share" />}
        {copied ? "کپی شد" : "اشتراک‌گذاری"}
      </button>
      <button
        type="button"
        className={saved ? "active" : ""}
        onClick={toggleSave}
      >
        <Icon name="bookmark" />
        {saved ? "ذخیره شد" : "ذخیره مقاله"}
      </button>
      <button type="button" onClick={() => window.print()}>
        <Icon name="print" />
        چاپ
      </button>
    </div>
  );
}
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(
        total <= 0
          ? 0
          : Math.min(100, Math.max(0, (window.scrollY / total) * 100)),
      );
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="readingProgress" aria-hidden="true">
      <i style={{ width: `${progress}%` }} />
    </div>
  );
}
