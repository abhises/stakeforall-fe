"use client";

import { LanguageSwitch } from "./LanguageSwitch";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import { useT } from "@/i18n/client";

/** Black top bar for pages anyone can open (startup pages, investor rooms). */
export function PublicBar({ children }: { children?: ReactNode }) {
  const t = useT();
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Logo dark />
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitch className="mr-1" />
          {children}
          <Link href="/#join" className="btn-lime">{t("Join Stakeforall")}</Link>
        </div>
      </div>
    </header>
  );
}
