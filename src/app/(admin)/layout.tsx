import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { RootFrame } from "@/components/RootFrame";
import { appMetadata } from "@/lib/siteMeta";

export const metadata = appMetadata;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RootFrame>
      <AdminShell>{children}</AdminShell>
    </RootFrame>
  );
}
