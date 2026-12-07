"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import { useT } from "@/i18n/client";
import { LanguageSwitch } from "./LanguageSwitch";

/** The small centered page used for password screens. */
export function AuthPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-12 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-3">
          <LanguageSwitch light />
          <Link href="/login" className="text-sm text-muted hover:text-ink">
            <span aria-hidden>← </span>{t("Back to login")}
          </Link>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 sm:py-12">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {intro && <p className="mt-2 text-sm text-muted sm:text-base">{intro}</p>}
        {children}
      </div>
    </div>
  );
}
