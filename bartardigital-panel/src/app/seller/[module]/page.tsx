import { notFound } from "next/navigation";
import { SellerOffersWorkspace } from "@/components/seller/SellerOffersWorkspace";
import { SellerOrdersWorkspace } from "@/components/seller/SellerOrdersWorkspace";
import { SellerModuleClient } from "@/components/seller/SellerModuleClient";

const modules = [
  "products",
  "offers",
  "pricing",
  "inventory",
  "orders",
  "shipments",
  "returns",
  "finance",
];

export function generateStaticParams() {
  return modules.map((module) => ({ module }));
}

export default async function SellerModule({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ offer?: string; q?: string; status?: string }>;
}) {
  const { module } = await params;
  const query = await searchParams;
  if (!modules.includes(module)) notFound();
  if (module === "offers" || module === "pricing")
    return (
      <SellerOffersWorkspace
        key={query.offer || module}
        initialOfferId={query.offer}
        pricingOnly={module === "pricing"}
      />
    );
  if (module === "orders")
    return (
      <SellerOrdersWorkspace
        key={`${query.q}:${query.status}`}
        initialQuery={query.q}
        initialStatus={query.status}
      />
    );
  return <SellerModuleClient module={module} />;
}
