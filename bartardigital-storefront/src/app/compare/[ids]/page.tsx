import { CompareView } from "@/components/CompareView";
export default async function ComparePathPage({params}:{params:Promise<{ids:string}>}){const {ids}=await params;return <CompareView ids={decodeURIComponent(ids).split(",")}/>}
