"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function CustomerAccountButton() {
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    const sync = () => setLoggedIn(Boolean(window.localStorage.getItem("bd_customer_token")));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("bd-customer-auth", sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener("bd-customer-auth", sync); };
  }, []);
  return <Link className="btAccountButton" href="/account"><Icon name="user"/><span><small>حساب کاربری</small><b>{loggedIn ? "پنل کاربری" : "ورود / ثبت‌نام"}</b></span></Link>;
}
