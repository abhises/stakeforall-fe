import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import type { ReactNode } from "react";
import { RootFrame } from "@/components/RootFrame";
import { LocaleProvider } from "@/i18n/client";
import { alternatesFor, isLocale, LOCALES } from "@/i18n/config";
import { textsFor } from "@/i18n/dictionaries";
import { getLocale, getT, getTextEdits } from "@/i18n/server";

export async function generateStaticParams() {
  return LOCALES.map((l) => ({ lang: l }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  return {
    title: { default: t("Stakeforall – Profit from every startup you help build"), template: "%s · Stakeforall" },
    description: t(
      "A startup cooperative. Bring your skills, build startups with a team, and get paid out from every project on the platform.",
    ),
    alternates: alternatesFor(locale, ""),
    openGraph: { locale: locale === "fi" ? "fi_FI" : "en_GB" },
  };
}

/** Root of the public website, in the language of the host (see src/proxy.ts). */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  if (!isLocale(await lang())) notFound();
  const [locale, edits] = await Promise.all([getLocale(), getTextEdits()]);
  return (
    <RootFrame lang={locale}>
      <LocaleProvider locale={locale} texts={textsFor(locale, edits)}>{children}</LocaleProvider>
    </RootFrame>
  );
}
