import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../styles/storefront-compat.css";
import "../styles/v15/fonts.css";
import "../styles/v17/index.css";
import "../styles/bartar-marketplace.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { api } from "@/lib/api";
import type { CSSProperties } from "react";
import { Suspense } from "react";
import { RouteProgress } from "@/components/RouteProgress";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { CompareDock } from "@/components/CompareDock";
import { GlobalSubmitFeedback } from "@/components/GlobalSubmitFeedback";
import { PushBootstrap } from "@/components/PushBootstrap";
import { AppHeartbeat } from "@/components/AppHeartbeat";
import { NetworkStatus } from "@/components/NetworkStatus";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "برتر دیجیتال | فروشگاه موبایل و کالای دیجیتال",
    template: "%s | برتر دیجیتال",
  },
  description:
    "بازارگاه تخصصی موبایل و کالای دیجیتال؛ مقایسه قیمت فروشندگان، خرید مطمئن، کالای کارکرده و مجله تخصصی فناوری.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
  robots: process.env.NEXT_PUBLIC_SITE_URL && process.env.STOREFRONT_PREVIEW !== "1"
    ? { index: true, follow: true }
    : { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#467ebe",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settingsResponse = await api.settings().catch(() => null);
  const settings =
    settingsResponse?.data && typeof settingsResponse.data === "object"
      ? (settingsResponse.data as Record<string, unknown>)
      : {};
  const cssVariables = {
    "--primary": "#467ebe",
    "--blue": "#467ebe",
    "--primary-hover": "#315f98",
    "--blue-dark": "#315f98",
    "--secondary": "#f58220",
    "--orange": "#f58220",
    "--orange2": "#ff9b45",
    "--success": "#467ebe",
    "--green": "#467ebe",
    "--danger": "#f58220",
    "--red": "#f58220",
    "--special": "#f58220",
    "--text": String(settings["theme.colors.text"] ?? "#363a3c"),
    "--muted": String(settings["theme.colors.muted"] ?? "#777777"),
    "--charcoal": String(settings["theme.colors.charcoal"] ?? "#363a3c"),
    "--page-bg": String(settings["theme.colors.background"] ?? "#f4f5f7"),
    "--soft": String(settings["theme.colors.background"] ?? "#f4f5f7"),
    "--surface": String(settings["theme.colors.surface"] ?? "#ffffff"),
    "--border": String(settings["theme.colors.border"] ?? "#e6e8ec"),
    "--line": String(settings["theme.colors.border"] ?? "#e6e8ec"),
    "--header-bg": String(settings["theme.colors.header"] ?? "#ffffff"),
    "--footer-bg": String(settings["theme.colors.footer"] ?? "#363a3c"),
    "--radius-card": `${String(settings["theme.radius.card"] ?? "15")}px`,
    "--radius-button": `${String(settings["theme.radius.button"] ?? "8")}px`,
    "--radius-input": `${String(settings["theme.radius.input"] ?? "8")}px`,
    "--container": `${String(settings["theme.layout.container"] ?? "1240")}px`,
    "--shadow-card": String(
      settings["theme.shadow.card"] ?? "0 4px 18px rgba(0,0,0,.08)",
    ),
    "--font-family": "IRANYekanX, Tahoma, Arial, sans-serif",
    "--base-font-size": `${String(settings["theme.typography.base_size"] ?? "14")}px`,
  } as CSSProperties;
  const skeleton = String(settings["theme.loading.skeleton"] ?? true);
  const routeBar = String(settings["theme.loading.route_bar"] ?? true);
  return (
    <html
      lang="fa"
      dir="rtl"
      data-skeleton={skeleton}
      data-route-bar={routeBar}
    >
      <head>
        <link
          rel="preload"
          href="/fonts/IRANYekanXVF.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body id="top" style={cssVariables}>
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <NetworkStatus />
        <ServiceWorkerRegistrar />
        <GlobalSubmitFeedback />
        <AppHeartbeat />
        <PushBootstrap />
        <Header />
        <main>{children}</main>
        <Footer />
        <CompareDock />
        <MobileBottomNav />
      </body>
    </html>
  );
}
