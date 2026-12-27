import { BlogMagazineView } from "@/components/BlogMagazineView";
export default async function BlogTagPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <BlogMagazineView filter={{tag:decodeURIComponent(slug)}}/>}
