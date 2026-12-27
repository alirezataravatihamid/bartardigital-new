"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

export function MagazineSearch({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initial);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/blog/search/${encodeURIComponent(value)}` : "/blog");
  }
  return <form className="magazineSearch" onSubmit={submit}>
    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجو در مجله…" aria-label="جستجو در مجله" />
    <button type="submit" aria-label="جستجو"><Icon name="search" /></button>
  </form>;
}
