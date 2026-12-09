"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ConceptCard, ConceptModal } from "@/components/public/concepts";
import { STAGE_LABEL, TILE_COLORS, progressOf } from "@/components/public/projectCard";
import { ErrorBox, Loading } from "@/components/ui";
import { useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { PublicConcept } from "@/lib/types";

/** Public startups that can take investors: in a sprint, past their milestone, or their own company. */
function useBackable() {
  const res = useResource(api.publicStartups);
  return { ...res, data: res.data?.filter((p) => p.stage !== "vote" && p.stage !== "stopped") };
}

/** Fills the interest form with a startup and scrolls to it. */
function pick(slug: string) {
  window.dispatchEvent(new CustomEvent("sfa:invest", { detail: slug }));
  document.getElementById("interest")?.scrollIntoView({ behavior: "smooth" });
}

export function TeamsToBack() {
  const t = useT();
  const { data, error, reload } = useBackable();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">{t("Teams you can back")}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Startups building right now.")}</h2>
        </div>
        <Link href="/our-projects" className="text-sm font-semibold underline underline-offset-4">{t("See all projects")}</Link>
      </div>
      {error && <div className="mt-8"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
      {!data && !error && <Loading />}
      {data && data.length === 0 && (
        <div className="mt-8 rounded-2xl bg-white p-8 ring-1 ring-line">
          <p className="text-lg font-semibold">{t("The first teams are forming now.")}</p>
          <p className="mt-2 text-muted">{t("Leave your details below and we'll tell you when the first startups are ready for investors.")}</p>
        </div>
      )}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data?.map((p) => {
          const progress = progressOf(p, t);
          return (
            <article key={p.slug} className="card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-bold">{p.name}</h3>
                <span className="shrink-0 rounded-md bg-lime-soft px-2 py-1 font-mono text-[11px]">{t(STAGE_LABEL[p.stage])}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{p.tagline}</p>
              {p.milestone && <p className="mt-4 text-[15px] text-ink/80">{t("Working towards: {milestone}", { milestone: p.milestone })}</p>}
              <div className="mt-4">
                <div className="flex justify-between text-xs">
                  <span className="text-muted">{progress.label}</span>
                  {progress.pct !== null && <span className="font-mono font-semibold">{progress.pct}%</span>}
                </div>
                {progress.pct !== null && (
                  <div className="mt-2 h-2 rounded-full bg-paper">
                    <div className="h-2 rounded-full bg-lime" style={{ width: `${progress.pct}%` }} />
                  </div>
                )}
                <p className="mt-2 text-xs text-muted">{t("Team of {n}", { n: p.teamSize })}</p>
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <button onClick={() => pick(p.slug)} className="btn-dark py-2">{t("Invest in {name}", { name: p.name })}</button>
                {p.websiteUrl ? (
                  <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="btn-line py-2">{t("View")} ↗</a>
                ) : (
                  <Link href={`/s/${p.slug}`} className="btn-line py-2">{t("View")}</Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/** The form names a concept as "concept:<id>"; the API resolves it to the pitch. */
const conceptKey = (id: string) => `concept:${id}`;

/** Pitches shared on the website: ideas still forming a team, open to early backers. */
export function ConceptsToBack() {
  const t = useT();
  const { data, error, reload } = useResource(api.publicConcepts);
  const [open, setOpen] = useState<PublicConcept | null>(null);
  if (data && data.length === 0) return null;
  const invest = (id: string) => {
    setOpen(null);
    pick(conceptKey(id));
  };
  return (
    <div className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">{t("Concepts")}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Ideas forming a team.")}</h2>
        </div>
        {data?.[0] && <p className="text-sm text-muted">{t("Pitched ideas. Each one starts once {n} members join.", { n: data[0].target })}</p>}
      </div>
      {error && <div className="mt-8"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
      {!data && !error && <Loading />}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data?.map((c, i) => (
          <ConceptCard key={c.id} c={c} tile={TILE_COLORS[(i + 1) % TILE_COLORS.length]!} onOpen={() => setOpen(c)} onInvest={() => invest(c.id)} />
        ))}
      </div>
      <ConceptModal concept={open} onClose={() => setOpen(null)} onInvest={open ? () => invest(open.id) : undefined} />
    </div>
  );
}

export function InterestForm() {
  const t = useT();
  const { data } = useBackable();
  const { data: concepts } = useResource(api.publicConcepts);
  const [startup, setStartup] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // "Invest in X" buttons pick the startup here.
  useListen(setStartup);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const amount = Number(String(f.get("amount") ?? "").replace(/[^\d]/g, ""));
    setBusy(true);
    setError(null);
    try {
      await api.investorInterest({
        name: String(f.get("name")),
        email: String(f.get("email")),
        amount: amount > 0 ? amount : undefined,
        startup,
        message: String(f.get("message") ?? ""),
      });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 rounded-3xl bg-ink p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <h2 className="text-3xl font-bold sm:text-4xl">{t("Interested in investing?")}</h2>
        <p className="mt-4 text-white/70">
          {t("Tell us which team and roughly how much. We'll reply by email with the details. Nothing is binding until you sign the investor agreement.")}
        </p>
      </div>
      {sent ? (
        <div className="self-center rounded-2xl bg-lime p-6 text-ink">
          <p className="text-lg font-bold">{t("Thanks, we got it.")}</p>
          <p className="mt-1">{t("We'll get back to you by email soon.")}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t("Name")}</span>
            <input name="name" required maxLength={80} autoComplete="name" className="input text-ink" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t("Email")}</span>
            <input name="email" type="email" required maxLength={200} autoComplete="email" className="input text-ink" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t("Startup")}</span>
            <select value={startup} onChange={(e) => setStartup(e.target.value)} className="input text-ink">
              <option value="">{t("Any / not sure yet")}</option>
              {data && data.length > 0 && (
                <optgroup label={t("Startups")}>
                  {data.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                </optgroup>
              )}
              {concepts && concepts.length > 0 && (
                <optgroup label={t("Concepts")}>
                  {concepts.map((c) => <option key={c.id} value={conceptKey(c.id)}>{c.title}</option>)}
                </optgroup>
              )}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t("Amount in mind (optional)")}</span>
            <input name="amount" inputMode="numeric" maxLength={12} placeholder={t("€1,000")} className="input text-ink" />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium">{t("Anything else? (optional)")}</span>
            <textarea name="message" rows={3} maxLength={1000} className="input text-ink" />
          </label>
          {error && <div className="sm:col-span-2"><ErrorBox error={error} /></div>}
          <button disabled={busy} className="btn-lime py-3 sm:col-span-2">{busy ? t("Sending…") : t("Send")}</button>
        </form>
      )}
    </div>
  );
}

function useListen(fn: (slug: string) => void) {
  useEffect(() => {
    const on = (e: Event) => fn((e as CustomEvent<string>).detail);
    window.addEventListener("sfa:invest", on);
    return () => window.removeEventListener("sfa:invest", on);
  }, [fn]);
}
