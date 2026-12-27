import type { Metadata } from "next";import { CatalogView } from "@/components/CatalogView";
export async function generateMetadata({params}:{params:Promise<{query:string}>}):Promise<Metadata>{const{query}=await params;return{title:`جستجوی ${decodeURIComponent(query)}`,robots:{index:false,follow:true}}}
export default async function Page({params}:{params:Promise<{query:string}>}){const{query}=await params;return <CatalogView params={{q:decodeURIComponent(query)}}/>}
