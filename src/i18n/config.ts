/**
 * Languages of the public website. English is the text in the code; every other language is a file in
 * ./locales (English text → translation) plus the edits made in Admin → Site texts.
 *
 * Adding a language (e.g. Swedish): add "sv" to LOCALES and LOCALE_NAMES, create locales/sv.json (it can start
 * empty, untranslated texts show in English), and point sv.stakeforall.com at the server. No other code changes.
 */
export const LOCALES = ["en", "fi"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", fi: "Suomi" };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

/**
 * Languages visitors can see. Finnish is switched off until its translation has been checked: fi.stakeforall.com
 * sends visitors to the English site and the EN · FI switch is hidden. Admins can still edit Finnish texts in
 * Admin → Site texts. To switch Finnish back on, add "fi" here.
 */
export const LIVE_LOCALES: readonly Locale[] = ["en"];
export const isLiveLocale = (v: unknown): v is Locale => LIVE_LOCALES.includes(v as Locale);

/** Public website, one host per language: stakeforall.com (English), fi.stakeforall.com, … */
export const SITE_HOST = "stakeforall.com";
export const siteUrl = (locale: Locale) => `https://${locale === DEFAULT_LOCALE ? "" : `${locale}.`}${SITE_HOST}`;

/** The language a host serves: "fi.stakeforall.com" and "fi.localhost:3000" → fi, anything else → English. */
export function localeForHost(host: string): Locale {
  const first = host.split(".")[0];
  return isLocale(first) && host.includes(".") ? first : DEFAULT_LOCALE;
}

/** The same host in another language: stakeforall.com ⇄ fi.stakeforall.com (also for fi.localhost:3000). */
export function hostFor(locale: Locale, currentHost: string) {
  const parts = currentHost.split(".");
  const base = (isLocale(parts[0]) || parts[0] === "www") && parts.length > 1 ? parts.slice(1).join(".") : currentHost;
  return locale === DEFAULT_LOCALE ? base : `${locale}.${base}`;
}

/** canonical + hreflang links for a path such as "/about" ("" for the home page). */
export function alternatesFor(locale: Locale, path: string) {
  return {
    canonical: `${siteUrl(locale)}${path}`,
    languages: { ...Object.fromEntries(LIVE_LOCALES.map((l) => [l, `${siteUrl(l)}${path}`])), "x-default": `${siteUrl(DEFAULT_LOCALE)}${path}` },
  };
}

/**
 * Id of a text: a hash of its English wording. Admin → Site texts stores edits under it.
 * Keep in sync with scripts/extract-texts.mjs.
 */
export function textKey(en: string) {
  let h1 = 0xdeadbeef ^ en.length;
  let h2 = 0x41c6ce57 ^ en.length;
  for (let i = 0; i < en.length; i++) {
    const c = en.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Texts of one language, by textKey(). */
export type Texts = Record<string, string>;
/** Edits from Admin → Site texts: { fi: { key: text }, en: { … } }. */
export type TextEdits = Record<string, Texts>;

/** `t("English text")`, or `t("Sprint {n}", { n: 3 })` with values filled in after translating. */
export type T = (en: string, vars?: Record<string, string | number>) => string;

export function makeT(texts: Texts): T {
  return (en, vars) => {
    const s = texts[textKey(en)] ?? en;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
  };
}

/** Dates in the page's language, e.g. "7 Dec 2026" / "7.12.2026". */
export const dateFormat = (locale: Locale, iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : locale, opts);

/** Marks a text outside a component (a list at the top of a file) for translation; translate it with t() when rendering. */
export const msg = (en: string) => en;
