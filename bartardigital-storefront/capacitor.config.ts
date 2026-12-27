import type { CapacitorConfig } from "@capacitor/cli";

const liveUrl = process.env.CAPACITOR_SERVER_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://bartardigital.com";

const config: CapacitorConfig = {
  appId: "com.bartardigital.storefront",
  appName: "BartarDigital",
  webDir: "mobile-dist",
  server: {
    url: liveUrl,
    androidScheme: "https",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
