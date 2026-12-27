import type { CapacitorConfig } from "@capacitor/cli";

const target = process.env.CAPACITOR_TARGET === "seller" ? "seller" : "main";
const remoteUrl = target === "seller" ? process.env.CAPACITOR_SELLER_URL : process.env.CAPACITOR_MAIN_URL;

const config: CapacitorConfig = {
  appId: target === "seller" ? "com.bartardigital.seller" : "com.bartardigital.main",
  appName: target === "seller" ? "BartarDigital Sellers" : "BartarDigital Main",
  webDir: target === "seller" ? "mobile-seller" : "mobile-main",
  server: {
    ...(remoteUrl ? { url: remoteUrl } : {}),
    androidScheme: "https",
    cleartext: false,
    allowNavigation: remoteUrl ? [new URL(remoteUrl).hostname] : [],
  },
  android: { allowMixedContent: false },
};

export default config;
