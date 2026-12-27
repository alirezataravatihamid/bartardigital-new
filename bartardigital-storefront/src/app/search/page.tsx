import { redirect } from "next/navigation";
export default async function Search({searchParams}:{searchParams:Promise<{q?:string}>}){const p=await searchParams;redirect(p.q?.trim()?`/search/${encodeURIComponent(p.q.trim())}`:"/products")}
