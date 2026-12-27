"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { login, requestOtp, verifyOtp } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const sellerMode = process.env.NEXT_PUBLIC_PANEL_MODE === "seller";
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"password" | "otp">("password");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = mode === "password"
        ? await login(identifier, password)
        : await verifyOtp(identifier, otp);
      if (remember) {
        window.localStorage.setItem("bd_token", result.token);
        window.sessionStorage.removeItem("bd_token");
      } else {
        window.sessionStorage.setItem("bd_token", result.token);
        window.localStorage.removeItem("bd_token");
      }
      router.replace("/");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "ورود انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp() {
    setError("");
    setBusy(true);
    try {
      await requestOtp(identifier);
      setOtpSent(true);
    } catch (otpError) {
      setError(otpError instanceof Error ? otpError.message : "ارسال کد انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="loginShell">
      <div className="loginBackdrop" />
      <section className="loginCard">
        <div className="loginBrand">
          <span className="brandMark"><i /><i /><i /></span>
          <div>
            <b>برتر دیجیتال</b>
            <small>{sellerMode ? "پنل فروشنده" : "پنل مدیریت"}</small>
          </div>
        </div>

        <div className="loginIntro">
          <span className="eyebrow">خوش آمدید</span>
          <h1>{sellerMode ? "ورود به مرکز فروشندگان" : "ورود به پنل مدیریت"}</h1>
          <p>با حساب سازمانی خود وارد شوید و فروشگاه را از یک محیط حرفه‌ای مدیریت کنید.</p>
        </div>

        <div className="loginTabs"><button type="button" className={mode === "password" ? "active" : ""} onClick={() => { setMode("password"); setOtpSent(false); setOtp(""); }}>رمز عبور</button><button type="button" className={mode === "otp" ? "active" : ""} onClick={() => { setMode("otp"); setOtpSent(false); setOtp(""); }}>ورود با کد پیامکی</button></div>
        <form className="loginForm" onSubmit={submit}>
          <label>
            ایمیل یا شماره موبایل
            <input
              dir="ltr"
              inputMode="email"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="ایمیل یا شماره موبایل"
              required
            />
          </label>
          {mode === "password" ? <label>
              رمز عبور
              <input
                dir="ltr"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="رمز عبور خود را وارد کنید"
                required
              />
            </label> : <label>
              کد ورود پیامکی
              <div className="otpInputRow"><input dir="ltr" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="۶ رقم" required={otpSent} /><button className="otpButton" type="button" onClick={sendOtp} disabled={busy}>{otpSent ? "ارسال دوباره" : "ارسال کد"}</button></div>
            </label>}
          <div className="loginMeta">
            <label className="checkLabel">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              مرا به خاطر بسپار
            </label>
            <button type="button" className="textButton" onClick={() => { setMode("otp"); setOtpSent(false); setOtp(""); }}>فراموشی رمز؟ ورود با کد</button>
          </div>
          {error ? <div className="formError" role="alert">{error}</div> : null}
          <button className="primary loginSubmit" type="submit" disabled={busy || (mode === "otp" && !otpSent)}>
            {busy ? <><span className="spinner small" /> در حال ورود…</> : "ورود امن به پنل"}
          </button>
        </form>

        <div className="loginFooter">
          <span className="secureBadge">⌁ اتصال امن و رمزنگاری‌شده</span>
        </div>
      </section>
    </main>
  );
}
