import { redirect } from "next/navigation";
import { CompareView } from "@/components/CompareView";
export default async function ComparePage({searchParams}:{searchParams:Promise<{ids?:string}>}){const {ids=""}=await searchParams;if(ids)redirect(`/compare/${encodeURIComponent(ids)}`);return <CompareView ids={[]}/>}
