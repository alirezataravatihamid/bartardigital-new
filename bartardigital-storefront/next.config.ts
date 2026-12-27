import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    const previewApi = process.env.STOREFRONT_PREVIEW === "1" ? process.env.API_INTERNAL_URL : undefined;
    if (!previewApi) return [];
    const base = previewApi.replace(/\/+$/, "");
    return [
      { source: "/preview-commerce/cart", destination: `${base}/cart` },
      { source: "/preview-commerce/cart/items/:item*", destination: `${base}/cart/items/:item*` },
      { source: "/preview-commerce/checkout/options", destination: `${base}/checkout/options` },
      { source: "/preview-commerce/checkout/promotion-preview", destination: `${base}/checkout/promotion-preview` },
      { source: "/preview-commerce/heartbeat", destination: `${base}/heartbeat` },
      { source: "/preview-commerce/catalog/suggestions", destination: `${base}/catalog/suggestions` },
      { source: "/preview-commerce/catalog/compare", destination: `${base}/catalog/compare` },
    ];
  },

  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
      {
        protocol: "https",
        hostname: "bartardigital.com",
      },
    ],
  },
};

export default nextConfig;
