import { textKey, type Locale, type TextEdits, type Texts } from "./config";
import fi from "./locales/fi.json";

/** Translations shipped with the code (English text → translation). English needs none. */
const FILES: Record<Locale, Record<string, string>> = { en: {}, fi };

const byKey = Object.fromEntries(
  Object.entries(FILES).map(([l, d]) => [l, Object.fromEntries(Object.entries(d).filter(([, v]) => v).map(([en, tr]) => [textKey(en), tr]))]),
) as Record<Locale, Texts>;

/** The texts a page in `locale` uses: the translation file with the admin edits on top. */
export function textsFor(locale: Locale, edits: TextEdits): Texts {
  return { ...byKey[locale], ...(edits[locale] ?? {}) };
}

/** Translation-file text per key, for Admin → Site texts. */
export const fileTexts = byKey;
