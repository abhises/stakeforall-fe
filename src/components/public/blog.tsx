"use client";

import { useState, type FormEvent } from "react";
import { ErrorBox } from "@/components/ui";
import { api } from "@/lib/api";

export const COVER_BG: Record<string, string> = {
  lime: "bg-lime",
  blue: "bg-[#e6ebfd]",
  amber: "bg-[#fdf0c8]",
  green: "bg-lime-soft",
  rose: "bg-[#fde5dc]",
  gray: "bg-[#eceef1]",
};

export const postDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Draft";

/** Post text: blank lines split blocks, "## " is a heading, lines starting "- " are a list. Rendered as text, never HTML. */
export function PostBody({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-5 text-[17px] leading-relaxed text-ink/85">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i} className="pt-4 text-2xl font-bold text-ink">{b.slice(3)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => l.trim().startsWith("- ")))
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-6">
              {lines.map((l, j) => <li key={j}>{l.trim().slice(2)}</li>)}
            </ul>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {l}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** "One email when a sprint ends." */
export function SubscribeBand() {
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
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-3xl font-bold sm:text-5xl">One email when a sprint ends.</h2>
          <p className="mt-3 text-ink/80">What we tried, what we learned, what&apos;s next. No spam.</p>
        </div>
        {done ? (
          <p className="rounded-2xl bg-white/60 p-5 font-semibold">Thanks! You&apos;ll hear from us when the next sprint ends.</p>
        ) : (
          <form onSubmit={submit} className="w-full">
            <label htmlFor="subscribe-email" className="label">Email</label>
            <div className="flex gap-2">
              <input id="subscribe-email" name="email" type="email" required maxLength={200} autoComplete="email" className="input py-3" />
              <button disabled={busy} className="btn-dark shrink-0 px-5">{busy ? "…" : "Subscribe"}</button>
            </div>
            {error && <div className="mt-3"><ErrorBox error={error} /></div>}
          </form>
        )}
      </div>
    </section>
  );
}
