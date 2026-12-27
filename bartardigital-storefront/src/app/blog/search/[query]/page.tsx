import { BlogMagazineView } from "@/components/BlogMagazineView";
export default async function BlogSearchPage({params}:{params:Promise<{query:string}>}){const {query}=await params;return <BlogMagazineView filter={{q:decodeURIComponent(query)}}/>}
