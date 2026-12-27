import Link from "next/link";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const response = await api.reviews("?per_page=40").catch(() => ({ data: [] }));
  const reviews = response.data ?? [];
  return <div className="container page"><section className="blogHero reviewHero"><small>صدای مشتریان</small><h1>تجربه خریداران برتر دیجیتال</h1><p>فقط دیدگاه‌های منتشرشده در پنل مدیریت در این صفحه نمایش داده می‌شوند.</p></section><section className="section">{reviews.length ? <div className="reviewGrid reviewGridPage">{reviews.map(review => <article className="reviewCard" key={review.id}><div className="ratingStars" aria-label={`${review.rating} از ۵ ستاره`}>{Array.from({length:5},(_,index)=><Icon name="star" className={index<review.rating?"active":""} key={index}/>)}</div>{review.title ? <h3>{review.title}</h3> : null}<p>{review.body}</p><div><span className="reviewAvatar">{review.author_name.slice(0,1)}</span><span><b>{review.author_name}</b><small>{review.is_verified_purchase ? "خرید ثبت‌شده" : "دیدگاه مشتری"}{review.product ? ` · ${review.product.name}` : ""}</small></span></div>{review.product ? <Link className="reviewProductLink" href={`/product/${review.product.slug}`}>مشاهده محصول <Icon name="external"/></Link> : null}</article>)}</div> : <div className="emptyState">هنوز دیدگاه منتشرشده‌ای برای نمایش وجود ندارد.</div>}</section><section className="faqPanel"><div><small>تجربه شما</small><h2>دیدگاه از صفحه همان محصول ثبت می‌شود</h2><p>بعد از ثبت، دیدگاه برای بررسی به پنل مدیریت می‌رود و پس از بررسی منتشر می‌شود.</p></div><Link className="primary" href="/products">انتخاب محصول</Link></section></div>;
}
