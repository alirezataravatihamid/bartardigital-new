import { CartItems } from "@/components/CartItems";
import { Icon } from "@/components/Icon";

export default function Cart() {
  return <div className="container page proCartPage btReferenceCartPage">
    <header className="commercePageHead btCartJourney"><div><h1>سبد خرید</h1></div><div className="checkoutStepsMini"><span className="active">۱ سبد</span><span>۲ ارسال</span><span>۳ پرداخت</span><span>۴ تکمیل سفارش</span></div></header>
    <CartItems />
    <section className="cartAssurance"><article><b><Icon name="shield"/>ضمانت اصالت</b><span>مشخصات گارانتی هر کالا قبل از ثبت سفارش قابل انتخاب است.</span></article><article><b><Icon name="return"/>امکان پیگیری مرجوعی</b><span>طبق شرایط همان محصول و سفارش.</span></article><article><b><Icon name="truck"/>زمان تحویل شفاف</b><span>روش و بازه تحویل بر اساس شهر شما در مرحله ثبت سفارش نمایش داده می‌شود.</span></article></section>
  </div>;
}
