import { CatalogView } from "@/components/CatalogView";import { parseCatalogSegments } from "@/lib/catalog-route";
export default async function Page({params}:{params:Promise<{segments:string[]}>}){const{segments}=await params;return <CatalogView params={parseCatalogSegments(segments)}/>}
