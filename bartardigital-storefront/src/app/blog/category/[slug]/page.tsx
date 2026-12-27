import { BlogMagazineView } from "@/components/BlogMagazineView";
export default async function BlogCategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <BlogMagazineView filter={{category:decodeURIComponent(slug)}}/>}
