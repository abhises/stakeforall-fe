"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_LOCALE, makeT, type Locale, type Texts } from "./config";

const LocaleContext = createContext<{ locale: Locale; texts: Texts }>({ locale: DEFAULT_LOCALE, texts: {} });

/** Set by the public site's root layout with the texts of its language. */
export function LocaleProvider({ locale, texts, children }: { locale: Locale; texts: Texts; children: ReactNode }) {
  const value = useMemo(() => ({ locale, texts }), [locale, texts]);
  return <LocaleContext value={value}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext).locale;

/** `t()` for Client Components. Outside the public site (member area, admin) it returns the English text. */
export function useT() {
  const { texts } = useContext(LocaleContext);
  return useMemo(() => makeT(texts), [texts]);
}
