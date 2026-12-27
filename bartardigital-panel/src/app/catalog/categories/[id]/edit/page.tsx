import { CatalogForm } from "@/components/CatalogForm";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CatalogForm kind="category" entityId={id} />; }
