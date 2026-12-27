import { PostEditor } from "@/components/PostEditor";
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <div className="page wide"><div className="pageHead"><div><small>بلاگ حرفه‌ای</small><h1>ویرایش نوشته</h1></div></div><PostEditor contentTypeKey="post" contentId={id} /></div>; }
