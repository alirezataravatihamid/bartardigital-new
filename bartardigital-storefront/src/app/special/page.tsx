import type { Metadata } from "next";
import { api } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "پیشنهادهای ویژه", description: "محصولات دارای تخفیف و فروش ویژه برتر دیجیتال" };
export const dynamic = "force-dynamic";

export default async function SpecialPage() {
  const products = await api.products("?sale=1&sort=featured&per_page=48").catch(() => ({ data: [] }));
  return <div className="container page specialPage"><section className="specialHero"><div><small>پیشنهادهای محدود</small><h1>پیشنهادهای ویژه برتر دیجیتال</h1><p>کالاهای دارای قیمت ویژه و بازه تخفیف فعال.</p></div><span>٪</span></section>{products.data.length ? <div className="productGrid">{products.data.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="emptyState"><h2>فروش ویژه فعالی وجود ندارد</h2><p>از پنل مدیریت برای محصول، قیمت قبل از تخفیف و زمان شروع/پایان فروش ویژه تعیین کنید.</p></div>}</div>;
}
