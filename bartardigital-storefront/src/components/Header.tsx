import Link from "next/link";
import { api, type MenuItem } from "@/lib/api";
import { Logo } from "./Logo";
import { CartBadge } from "./CartBadge";
import { PredictiveSearch } from "./PredictiveSearch";
import { CategoryMegaMenu } from "./CategoryMegaMenu";
import { CustomerNotificationBell } from "./CustomerNotificationBell";
import { CustomerAccountButton } from "./CustomerAccountButton";
import { LocationSelector } from "./LocationSelector";
import { MobileStoreMenu } from "./MobileStoreMenu";

const fallbackMenu: MenuItem[] = [
  {
    id: "special",
    label: "فروش شگفت‌انگیز",
    url: "/special",
    css_classes: ["navHot"],
  },
  { id: "used", label: "کالای کارکرده", url: "/used" },
  { id: "blog", label: "بلاگ برتر دیجیتال", url: "/blog" },
  { id: "contact", label: "تماس با ما", url: "/contact" },
];

function Icon({
  name,
}: {
  name:
    | "user"
    | "cart"
    | "pin"
    | "menu"
    | "bolt"
    | "phone"
    | "shield"
    | "close";
}) {
  const paths = {
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.8 20c.7-4.1 3.1-6 7.2-6s6.5 1.9 7.2 6" />
      </>
    ),
    cart: (
      <>
        <path d="M3 4h2l2 10h9.5l2-7H6" />
        <circle cx="9" cy="19" r="1.4" />
        <circle cx="17" cy="19" r="1.4" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    bolt: <path d="M13.2 2 5.5 13h5.8L10.8 22 18.5 10h-5.8L13.2 2Z" />,
    phone: (
      <path d="M7.2 3.4 4.8 5.2c-.7.5-.9 1.4-.5 2.2 2.7 5.6 6.8 9.7 12.4 12.4.8.4 1.7.2 2.2-.5l1.8-2.4c.5-.7.4-1.7-.3-2.3l-2.8-2.2c-.6-.5-1.5-.5-2.1 0l-1.5 1.3a13.4 13.4 0 0 1-4-4l1.3-1.5c.5-.6.5-1.5 0-2.1L9.4 3.7c-.6-.8-1.5-.9-2.2-.3Z" />
    ),
    shield: (
      <path d="M12 2 5 5v5c0 4.8 2.8 8.5 7 10 4.2-1.5 7-5.2 7-10V5l-7-3Zm-3 9 2 2 4-4" />
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

export async function Header() {
  const [categoryResponse, menuResponse] = await Promise.all([
    api.categories().catch(() => ({ data: [] })),
    api.menu("primary").catch(() => ({
      data: { id: "", name: "", location: "primary", items: fallbackMenu },
    })),
  ]);
  const categories = categoryResponse.data ?? [];
  const menuItems = menuResponse.data.items?.length
    ? menuResponse.data.items
    : fallbackMenu;

  return (
    <header className="btHeader btReferenceHeader">
      <div className="container btHeaderMain">
        <MobileStoreMenu categories={categories} menuItems={menuItems} />
        <Logo />
        <PredictiveSearch />
        <div className="btHeaderActions">
          <CustomerNotificationBell />
          <CustomerAccountButton />
          <Link className="btCartButton" href="/cart" aria-label="سبد خرید">
            <Icon name="cart" />
            <span><small>سبد خرید</small><b>مشاهده سبد</b></span>
            <em><CartBadge /></em>
          </Link>
        </div>
      </div>

      <nav className="btNav" aria-label="ناوبری فروشگاه">
        <div className="container btNavInner">
          <CategoryMegaMenu categories={categories} />
          <div className="btNavLinks">
            {menuItems.map((item) => (
              <Link
                className={(item.css_classes || []).includes("navHot") ? "hot" : ""}
                href={item.url || "#"}
                key={item.id}
              >
                {(item.css_classes || []).includes("navHot") ? <Icon name="bolt" /> : null}
                {item.label}
              </Link>
            ))}
            <Link href="/contact">آدرس فروشگاه</Link>
          </div>
          <LocationSelector />
        </div>
      </nav>
    </header>
  );
}
