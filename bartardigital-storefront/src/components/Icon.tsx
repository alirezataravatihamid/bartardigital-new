import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "arrow" | "arrowLeft" | "arrowRight" | "arrowUp" | "bell" | "bookmark" | "box" | "calendar" | "cart" | "check" | "chevron"
  | "clock" | "close" | "compare" | "download" | "external" | "eye" | "filter" | "flash" | "heart" | "home"
  | "gamepad" | "headphones" | "image" | "info" | "laptop" | "location" | "pin" | "phone" | "bolt" | "menu" | "minus" | "mobile" | "orders" | "play" | "plug" | "plus" | "print" | "refresh"
  | "return" | "search" | "share" | "shield" | "sort" | "star" | "tablet" | "trash" | "truck" | "tv" | "user" | "wallet" | "watch" | "zoom";

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="M19 12H5m6-6-6 6 6 6" />,
    arrowLeft: <path d="M19 12H5m6-6-6 6 6 6" />,
    arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
    arrowUp: <><path d="M12 19V5" /><path d="m6 11 6-6 6 6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    bookmark: <path d="M6 4h12v17l-6-4-6 4V4Z" />,
    box: <><path d="m4 7 8-4 8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></>,
    cart: <><path d="M3 4h2l2 11h10l2-7H6" /><circle cx="9" cy="19" r="1" /><circle cx="17" cy="19" r="1" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    compare: <><path d="M7 7h11l-3-3m3 3-3 3M17 17H6l3 3m-3-3 3-3" /></>,
    download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
    external: <><path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M18 13v6H5V6h6" /></>,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
    filter: <path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" />,
    flash: <path d="m13 2-7 11h6l-1 9 7-12h-6l1-8Z" />,
    gamepad: <><path d="M7.5 8h9a5 5 0 0 1 4.8 6.4l-.8 2.8a2.5 2.5 0 0 1-4.2 1.1L14.5 16h-5l-1.8 2.3a2.5 2.5 0 0 1-4.2-1.1l-.8-2.8A5 5 0 0 1 7.5 8Z" /><path d="M7 11v4M5 13h4M16.5 12h.01M18.5 14h.01" /></>,
    headphones: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><path d="M4 14h3v6H5a1 1 0 0 1-1-1v-5ZM20 14h-3v6h2a1 1 0 0 0 1-1v-5Z" /></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m4 17 5-4 3 3 3-2 5 4" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    laptop: <><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2 19h20M8 19h8" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <path d="M6.6 3.5 9 8.2 6.9 10c1.1 2.4 2.9 4.2 5.3 5.3l1.8-2.1 4.7 2.4-.7 4.1c-.2 1-1.1 1.8-2.2 1.8C8.5 21.5 2.5 15.5 2.5 8.2c0-1 .8-2 1.8-2.2l2.3-.5Z" />,
    bolt: <path d="m13 2-7 11h6l-1 9 7-12h-6l1-8Z" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    minus: <path d="M5 12h14" />,
    mobile: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M10 5h4M11 19h2" /></>,
    orders: <><path d="M6 3h12v18H6z" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    play: <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>,
    plug: <><path d="M8 3v6M16 3v6M6 9h12v2a6 6 0 0 1-12 0V9ZM12 17v4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    print: <><path d="M7 9V3h10v6" /><path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M7 14h10v7H7z" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M19 12a7 7 0 1 1-2-5" /></>,
    return: <><path d="M9 7 4 12l5 5" /><path d="M4 12h10a6 6 0 0 1 6 6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    share: <><circle cx="18" cy="5" r="2" /><circle cx="6" cy="12" r="2" /><circle cx="18" cy="19" r="2" /><path d="m8 11 8-5M8 13l8 5" /></>,
    shield: <><path d="M12 3 5 6v5c0 4.5 2.7 8 7 10 4.3-2 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    sort: <path d="M8 6h10M8 12h7M8 18h4M4 5v14" />,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    tablet: <><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M11 18h2" /></>,
    trash: <><path d="M4 7h16" /><path d="m9 7 1-3h4l1 3M7 7l1 14h8l1-14M10 11v6M14 11v6" /></>,
    truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
    tv: <><rect x="3" y="5" width="18" height="13" rx="2" /><path d="m9 22 3-4 3 4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 3.5-7 8-7s7 2 8 7" /></>,
    wallet: <><path d="M3 6h16v13H3z" /><path d="M3 9h17a1 1 0 0 1 1 1v5h-6a3 3 0 0 1 0-6h6" /></>,
    watch: <><rect x="7" y="6" width="10" height="12" rx="3" /><path d="m9 6 1-4h4l1 4M9 18l1 4h4l1-4M12 9v3l2 1" /></>,
    zoom: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5M10.5 7.5v6M7.5 10.5h6" /></>,
  };
  return <svg {...common} {...props}>{paths[name]}</svg>;
}
