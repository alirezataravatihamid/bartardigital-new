import "./globals.css";
import "../styles/panel-compat.css";
import "../styles/tokens.css";
import "../styles/shell.css";
import "../styles/admin-components.css";
import "../styles/mobile.css";
import "../styles/v14/tokens.css";
import "../styles/v14/shell.css";
import "../styles/v14/foundation.css";
import "../styles/v14/dashboard.css";
import "../styles/v14/data.css";
import "../styles/v14/product-editor.css";
import "../styles/v14/seller.css";
import "../styles/v14/auth.css";
import "../styles/v14/content.css";
import "../styles/v14/business.css";
import "../styles/v14/settings.css";
import "../styles/v14/accessibility.css";
import "../styles/v15/fonts.css";
import "../styles/v15/workspace.css";
import "../styles/v15/bulk-editor.css";
import "../styles/v15/seller.css";
import { AuthGate } from "@/components/AuthGate";
import { PanelChrome } from "@/components/PanelChrome";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Suspense } from "react";
import { RouteProgress } from "@/components/RouteProgress";
import { GlobalSubmitFeedback } from "@/components/GlobalSubmitFeedback";
import { PushBootstrap } from "@/components/PushBootstrap";
export default function Layout({ children }: { children: React.ReactNode }) {
  const sellerMode = process.env.NEXT_PUBLIC_PANEL_MODE === "seller";
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link
          rel="preload"
          href="/fonts/IRANYekanXVF.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <ThemeProvider>
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
          <GlobalSubmitFeedback />
          <PushBootstrap />
          <AuthGate>
            <PanelChrome sellerMode={sellerMode}>{children}</PanelChrome>
          </AuthGate>
        </ThemeProvider>
      </body>
    </html>
  );
}
