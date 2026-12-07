import type { ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { RootFrame } from "@/components/RootFrame";
import { appMetadata } from "@/lib/siteMeta";

export const metadata = appMetadata;

/** Every page in this group needs a logged-in member; each page waits for the session itself. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RootFrame>
      <AppShell>{children}</AppShell>
    </RootFrame>
  );
}
