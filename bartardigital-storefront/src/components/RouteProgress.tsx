"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function RouteProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const route = `${pathname}?${search.toString()}`;
  const [navigation, setNavigation] = useState({ route, pending: false });
  if (navigation.route !== route) setNavigation({ route, pending: false });

  useEffect(() => {
    let timeout: number | undefined;
    const onClick = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (
        !anchor ||
        event.defaultPrevented ||
        event.button !== 0 ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const url = new URL(anchor.href, location.href);
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      setNavigation({ route, pending: true });
      window.clearTimeout(timeout);
      timeout = window.setTimeout(
        () =>
          setNavigation((current) =>
            current.route === route ? { route, pending: false } : current,
          ),
        8000,
      );
    };
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("click", onClick, true);
    };
  }, [route]);

  return (
    <div
      className={`routeProgress ${navigation.route === route && navigation.pending ? "active" : ""}`}
      aria-hidden="true"
    >
      <i />
    </div>
  );
}
