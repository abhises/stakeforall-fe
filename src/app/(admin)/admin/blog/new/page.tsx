"use client";

import { AdminOnly } from "@/components/admin/AdminShell";
import { PostEditor } from "@/components/admin/PostEditor";

export default function NewPostPage() {
  return (
    <AdminOnly>
      <PostEditor />
    </AdminOnly>
  );
}
