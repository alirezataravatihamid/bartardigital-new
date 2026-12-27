import { PostEditor } from "@/components/PostEditor";
export default async function EditPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <div className="page wide"><div className="pageHead"><div><small>مدیریت برگه‌ها</small><h1>ویرایش برگه</h1></div></div><PostEditor contentTypeKey="page" contentId={id} /></div>; }
