import type { ReactNode } from "react";
import { RootFrame } from "@/components/RootFrame";
import { appMetadata } from "@/lib/siteMeta";

export const metadata = appMetadata;

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return <RootFrame>{children}</RootFrame>;
}
