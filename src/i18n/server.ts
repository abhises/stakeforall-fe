import { cacheLife, cacheTag } from "next/cache";
import { lang } from "next/root-params";
import { alternatesFor, DEFAULT_LOCALE, isLocale, makeT, type Locale, type TextEdits } from "./config";
import { textsFor } from "./dictionaries";

/** The API from the web server: inside Docker the API container, locally the dev API. */
const SERVER_API = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, "") ?? "http://localhost:4000";

/** Edits from Admin → Site texts, refreshed every minute. Without the API the site uses the texts from the code. */
export async function getTextEdits(): Promise<TextEdits> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("texts");
  try {
    const res = await fetch(`${SERVER_API}/api/public/texts`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    return ((await res.json()) as { data: TextEdits }).data;
  } catch (err) {
    console.warn(`[i18n] Could not load edited texts from ${SERVER_API}, using the texts from the code.`, (err as Error).message);
    return {};
  }
}

/** Language of the current page, from the [lang] root segment. */
export async function getLocale(): Promise<Locale> {
  const l = await lang();
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

/** `t()` for Server Components. */
export async function getT() {
  const [locale, edits] = await Promise.all([getLocale(), getTextEdits()]);
  return makeT(textsFor(locale, edits));
}

/** Title, description and language links for a public page. Pass English; it is translated like any text. */
export async function pageMetadata(path: string, title: string, description?: string) {
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  return {
    title: t(title),
    ...(description ? { description: t(description) } : {}),
    alternates: alternatesFor(locale, path),
  };
}
