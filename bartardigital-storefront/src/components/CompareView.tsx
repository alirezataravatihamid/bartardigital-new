import Link from "next/link";
import { api } from "@/lib/api";
import { Icon } from "./Icon";
import { CompareMatrix } from "./CompareMatrix";

export async function CompareView({ ids }: { ids: string[] }) {
  const list = ids.map((value) => value.trim()).filter(Boolean).slice(0, 4);
  if (list.length < 2) return <div className="container page"><div className="emptyState compareEmptyV10"><i><Icon name="compare"/></i><h1>مقایسه کالاها</h1><p>حداقل دو کالا را از کارت یا صفحه محصول به مقایسه اضافه کنید.</p><Link className="primary" href="/products">انتخاب کالاها</Link></div></div>;
  const response = await api.compareProducts(list).catch(() => ({ data: [] }));
  if (response.data.length < 2) return <div className="container page"><div className="emptyState"><h1>کالاهای مقایسه پیدا نشدند</h1><Link className="primary" href="/products">بازگشت به فروشگاه</Link></div></div>;
  return <div className="container page comparePageV10"><CompareMatrix initialProducts={response.data}/></div>;
}
