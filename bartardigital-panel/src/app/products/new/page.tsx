import { ProductForm } from "@/components/ProductForm";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ copy?: string | string[] }>;
}) {
  const { copy } = await searchParams;
  const copyFrom = typeof copy === "string" ? copy : undefined;
  return <ProductForm key={copyFrom} copyFrom={copyFrom} />;
}
