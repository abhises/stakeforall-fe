import { Suspense } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { PostEditor } from "@/components/admin/PostEditor";
import { Loading } from "@/components/ui";

export default function EditPostPage({ params }: PageProps<"/admin/blog/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/admin/blog/[id]">["params"] }) {
  const { id } = await params;
  return (
    <AdminOnly>
      <PostEditor key={id} id={id} />
    </AdminOnly>
  );
}
