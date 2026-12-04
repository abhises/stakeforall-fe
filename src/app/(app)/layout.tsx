import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";

/** Every page in this group needs a logged-in member; each page waits for the session itself. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
