"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useLocale } from "@/i18n/client";
import { hostFor, LIVE_LOCALES } from "@/i18n/config";

/** EN · FI: the same page in another language. /fi/about is redirected to fi.stakeforall.com/about by src/proxy.ts. */
export function LanguageSwitch({ className = "", light }: { className?: string; /** on a white page */ light?: boolean }) {
  // Hidden while only one language is live (see LIVE_LOCALES).
  if (LIVE_LOCALES.length < 2) return null;
  // The path is only known at request time; until then the links point at each language's home page.
  return (
    <Suspense fallback={<Links path="/" className={className} light={light} />}>
      <CurrentPage className={className} light={light} />
    </Suspense>
  );
}

function CurrentPage({ className, light }: { className: string; light?: boolean }) {
  return <Links path={usePathname() || "/"} className={className} light={light} />;
}

function Links({ path, className, light }: { path: string; className: string; light?: boolean }) {
  const locale = useLocale();
  return (
    <div className={`flex items-center gap-1 font-mono text-xs ${className}`}>
      {LIVE_LOCALES.map((l) =>
        l === locale ? (
          <span key={l} className={`rounded px-1.5 py-0.5 font-semibold ${light ? "text-ink" : "text-white"}`} aria-current="true">{l.toUpperCase()}</span>
        ) : (
          <a
            key={l}
            href={`/${l}${path === "/" ? "" : path}`}
            hrefLang={l}
            // Go straight to the other language's host. The /en… address redirects there too, but the dev server
            // shortens a redirect from fi.localhost to localhost into "/", which would keep you on the Finnish site.
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- another host, not an internal page
              window.location.assign(`${window.location.protocol}//${hostFor(l, window.location.host)}${path}${window.location.search}`);
            }} className={`rounded px-1.5 py-0.5 ${light ? "text-muted hover:text-ink" : "text-white/50 hover:text-white"}`}>
            {l.toUpperCase()}
          </a>
        ),
      )}
    </div>
  );
}
