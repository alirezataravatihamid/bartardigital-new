import { SellerProductsClient } from "@/components/seller/SellerProductsClient";
export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return <SellerProductsClient key={tab || "mine"} initialTab={tab} />;
}
