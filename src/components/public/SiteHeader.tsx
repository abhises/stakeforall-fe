"use client";

import Link from "next/link";
import { Logo } from "@/components/ui";
import { useT } from "@/i18n/client";
import { msg } from "@/i18n/config";
import { LanguageSwitch } from "./LanguageSwitch";

const LINKS = [
  { href: "/#how", label: msg("How it works") },
  { href: "/our-projects", label: msg("Our projects") },
  { href: "/investors", label: msg("Investors") },
  { href: "/about", label: msg("About us") },
  { href: "/blog", label: msg("Blog") },
];

export type SitePage = "projects" | "investors" | "about" | "blog";
const PAGE_HREF: Record<SitePage, string> = { projects: "/our-projects", investors: "/investors", about: "/about", blog: "/blog" };

/** The black top bar of the public website. `active` underlines the current page. */
export function SiteHeader({ active }: { active?: SitePage }) {
  const t = useT();
  const current = active ? PAGE_HREF[active] : null;
  const cls = (href: string) =>
    href === current ? "text-white underline decoration-lime decoration-2 underline-offset-8" : "hover:text-white";
  return (
    <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4">
        <Logo dark />
        <div className="hidden items-center gap-7 text-sm text-white/70 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={cls(l.href)} aria-current={l.href === current ? "page" : undefined}>
              {t(l.label)}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitch className="mr-1 hidden sm:flex" />
          <Link href="/login" className="btn rounded-lg px-3 py-1.5 text-white ring-1 ring-white/30 hover:bg-white/10">
            <span className="sm:hidden">{t("Log in")}</span>
            <span className="hidden sm:inline">{t("Member login")}</span>
          </Link>
          <Link href="/#join" className="btn-lime rounded-lg px-3 py-1.5">{t("Join")}</Link>
        </div>
      </nav>
      <div className="no-scrollbar flex gap-5 overflow-x-auto border-t border-white/10 px-4 py-2 text-xs whitespace-nowrap text-white/70 sm:justify-center lg:hidden">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={cls(l.href)}>{t(l.label)}</Link>
        ))}
        <LanguageSwitch className="sm:hidden" />
      </div>
    </header>
  );
}
