"use client";
import { useEffect } from "react";
import { StorefrontErrorView } from "@/components/StorefrontErrorView";
export default function ErrorPage({error,reset}:{error:Error & {digest?:string};reset:()=>void}){useEffect(()=>console.error(error),[error]);return <StorefrontErrorView kind="server" code="500" title="این بخش موقتا پاسخ نداد" description="سفارش و اطلاعات حساب شما محفوظ است. دوباره تلاش کنید؛ اگر خطا ادامه داشت از صفحه اصلی وارد شوید." retry={reset}/>}
