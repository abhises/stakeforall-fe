"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useLocale } from "@/i18n/client";
import { LOCALES } from "@/i18n/config";

/** EN · FI: the same page in another language. /fi/about is redirected to fi.stakeforall.com/about by src/proxy.ts. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  // The path is only known at request time; until then the links point at each language's home page.
  return (
    <Suspense fallback={<Links path="/" className={className} />}>
      <CurrentPage className={className} />
    </Suspense>
  );
}

function CurrentPage({ className }: { className: string }) {
  return <Links path={usePathname() || "/"} className={className} />;
}

function Links({ path, className }: { path: string; className: string }) {
  const locale = useLocale();
  return (
    <div className={`flex items-center gap-1 font-mono text-xs ${className}`}>
      {LOCALES.map((l) =>
        l === locale ? (
          <span key={l} className="rounded px-1.5 py-0.5 font-semibold text-white" aria-current="true">{l.toUpperCase()}</span>
        ) : (
          <a key={l} href={`/${l}${path === "/" ? "" : path}`} hrefLang={l} className="rounded px-1.5 py-0.5 text-white/50 hover:text-white">
            {l.toUpperCase()}
          </a>
        ),
      )}
    </div>
  );
}
