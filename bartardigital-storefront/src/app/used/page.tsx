import type { Metadata } from "next";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = {
  title: "کالاهای کارکرده",
  description: "خرید کالای کارکرده کارشناسی‌شده با گزارش وضعیت و ضمانت برتر دیجیتال",
};
export const dynamic = "force-dynamic";

export default async function UsedPage() {
  const products = await api
    .products("?condition=used&sort=newest&per_page=48")
    .catch(() => ({ data: [] }));

  return (
    <div className="container page usedPage">
      <section className="usedHero">
        <div>
          <small>انتخاب اقتصادی و مطمئن</small>
          <h1>کالاهای کارکرده کارشناسی‌شده</h1>
          <p>
            وضعیت ظاهری، سلامت فنی، مهلت تست و موجودی هر دستگاه پیش از خرید شفاف است.
          </p>
        </div>
        <span>
          <Icon name="refresh" />
        </span>
      </section>
      {products.data.length ? (
        <div className="productGrid proProductGrid">
          {products.data.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="emptyState">
          <h2>کالای کارکرده‌ای موجود نیست</h2>
          <p>
            محصولات کارکرده پس از کارشناسی و تایید در این بخش نمایش داده می‌شوند.
          </p>
        </div>
      )}
    </div>
  );
}
