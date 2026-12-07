"use client";

import Link from "next/link";
import { Logo } from "@/components/ui";
import { useT } from "@/i18n/client";
import { msg } from "@/i18n/config";
import { LanguageSwitch } from "./LanguageSwitch";

const LINKS = [
  { href: "/", label: msg("Home") },
  { href: "/our-projects", label: msg("Our projects") },
  { href: "/investors", label: msg("Investors") },
  { href: "/blog", label: msg("Blog") },
  { href: "/about", label: msg("About us") },
  { href: "/login", label: msg("Member login") },
];

/** The black footer of the public website. */
export function SiteFooter() {
  const t = useT();
  return (
    <footer className="bg-ink text-white/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-8 text-sm sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Logo dark />
          <span>{t("stakeforall.com · Helsinki region · Europe")}</span>
          <LanguageSwitch />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="underline-offset-4 hover:text-white hover:underline">{t(l.label)}</Link>
          ))}
        </div>
      </div>
    </footer>
  );
}

/** Lime call-to-action band used at the bottom of public pages. */
export function CtaBand({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="bg-lime">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-5 py-14 sm:px-6 sm:py-20">
        <div>
          <h2 className="text-3xl font-bold sm:text-5xl">{title}</h2>
          <p className="mt-3 text-ink/80">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">{children}</div>
      </div>
    </section>
  );
}
