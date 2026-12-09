"use client";

import { useState, type FormEvent } from "react";
import { ErrorBox } from "@/components/ui";
import { useT } from "@/i18n/client";
import { dateFormat, msg, type Locale } from "@/i18n/config";
import { api } from "@/lib/api";

export const COVER_BG: Record<string, string> = {
  lime: "bg-lime",
  blue: "bg-[#e6ebfd]",
  amber: "bg-[#fdf0c8]",
  green: "bg-lime-soft",
  rose: "bg-[#fde5dc]",
  gray: "bg-[#eceef1]",
};

/** Blog categories (the API's BLOG_CATEGORIES), marked so they can be translated. */
export const CATEGORY_LABELS = [msg("Sprints"), msg("How it works"), msg("Member stories"), msg("AI & tools")];

export const postDate = (iso: string | null, locale: Locale = "en") => (iso ? dateFormat(locale, iso) : "Draft");

/** "One email when a sprint ends." */
export function SubscribeBand() {
  const t = useT();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.subscribe(String(new FormData(e.currentTarget).get("email")));
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-lime">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-8 px-5 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-3xl font-bold sm:text-5xl">{t("One email when a sprint ends.")}</h2>
          <p className="mt-3 text-ink/80">{t("What we tried, what we learned, what's next. No spam.")}</p>
        </div>
        {done ? (
          <p className="rounded-2xl bg-white/60 p-5 font-semibold">{t("Thanks! You'll hear from us when the next sprint ends.")}</p>
        ) : (
          <form onSubmit={submit} className="w-full">
            <label htmlFor="subscribe-email" className="label">{t("Email")}</label>
            <div className="flex gap-2">
              <input id="subscribe-email" name="email" type="email" required maxLength={200} autoComplete="email" className="input py-3" />
              <button disabled={busy} className="btn-dark shrink-0 px-5">{busy ? "…" : t("Subscribe")}</button>
            </div>
            {error && <div className="mt-3"><ErrorBox error={error} /></div>}
          </form>
        )}
      </div>
    </section>
  );
}
