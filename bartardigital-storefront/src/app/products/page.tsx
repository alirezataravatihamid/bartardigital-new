import { redirect } from "next/navigation";
import { CatalogView } from "@/components/CatalogView";
import { buildCatalogPath, type CatalogRouteParams } from "@/lib/catalog-route";
export default async function Products({searchParams}:{searchParams:Promise<CatalogRouteParams>}){const legacy=await searchParams;if(Object.values(legacy).some(Boolean))redirect(buildCatalogPath(legacy));return <CatalogView params={{}}/>}
