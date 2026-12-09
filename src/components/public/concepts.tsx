"use client";

import Link from "next/link";
import { useCallback } from "react";
import { ErrorBox, Loading, Modal } from "@/components/ui";
import { useT } from "@/i18n/client";
import { msg } from "@/i18n/config";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { PublicConcept } from "@/lib/types";

/** A pitch shared on the website. `onInvest` replaces the link to /investors (used on that page itself). */
export function ConceptCard({ c, tile, onOpen, onInvest }: { c: PublicConcept; tile: string; onOpen: () => void; onInvest?: () => void }) {
  const t = useT();
  return (
    <article className="flex flex-col rounded-2xl border border-dashed border-line bg-paper/60 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${tile}`} aria-hidden>
            {c.title.charAt(0).toUpperCase()}
          </span>
          <h3 className="truncate text-xl font-bold">{c.title}</h3>
        </div>
        <span className="shrink-0 rounded-md border border-dashed border-ink/30 px-2 py-1 font-mono text-[11px]">{t("Concept")}</span>
      </div>
      {c.summary && <p className="mt-4 line-clamp-3 text-[15px] text-ink/80">{c.summary}</p>}
      <p className="mt-5 text-xs text-muted">{t("Team forming · {n} members to start", { n: c.target })}</p>
      <div className="mt-2 flex gap-1" role="img" aria-label={t("{n} of {target} interested", { n: c.interested, target: c.target })}>
        {Array.from({ length: c.target }, (_, i) => (
          <span key={i} className={`h-1.5 w-5 rounded-full ${i < c.interested ? "bg-ink" : "bg-line"}`} />
        ))}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
        <button onClick={onOpen} className={`btn-dark py-2 ${c.prototypeUrl ? "" : "col-span-2"}`}>{t("View project")}</button>
        {c.prototypeUrl && (
          <a href={c.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-line px-2 py-2">{t("Prototype")} ↗</a>
        )}
        {onInvest ? (
          <button onClick={onInvest} className="btn-lime col-span-2 py-2">{t("Invest in this project")}</button>
        ) : (
          <Link href="/investors" className="btn-lime col-span-2 py-2">{t("Invest in this project")}</Link>
        )}
      </div>
    </article>
  );
}

const CONCEPT_PARTS = [
  { group: msg("The idea"), items: [[msg("Problem"), "problem"], [msg("Why now"), "whyNow"]] },
  { group: msg("The market"), items: [[msg("Competitors / alternatives"), "competitors"]] },
  { group: msg("SWOT"), items: [[msg("Strengths"), "strengths"], [msg("Weaknesses"), "weaknesses"], [msg("Opportunities"), "opportunities"], [msg("Threats"), "threats"]] },
  { group: msg("Anything else"), items: [[msg("Extra comments"), "extra"]] },
] as const;

export function ConceptModal({ concept, onClose, onInvest }: { concept: PublicConcept | null; onClose: () => void; onInvest?: () => void }) {
  const t = useT();
  const id = concept?.id;
  const fetcher = useCallback(() => (id ? api.publicConcept(id) : Promise.resolve(null)), [id]);
  const { data: c, error } = useResource(fetcher);
  return (
    <Modal open={!!concept} onClose={onClose} title={concept?.title ?? ""}>
      {error && <ErrorBox error={error} />}
      {!c && !error && <Loading />}
      {c && c.id === id && (
        <div className="space-y-5 leading-relaxed">
          <p className="text-xs text-muted">{t("Pitched by {name}", { name: c.pitchedBy })}</p>
          {c.summary && <p className="text-lg whitespace-pre-line">{c.summary}</p>}
          {c.prototypeUrl && (
            <p>
              <span className="font-semibold">{t("Prototype")}: </span>
              <a href={c.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-4 hover:text-lime-deep">
                {c.prototypeUrl}
              </a>
            </p>
          )}
          {c.body && <div className="whitespace-pre-line">{c.body}</div>}
          {CONCEPT_PARTS.map((g) => {
            const items = g.items.filter(([, key]) => c[key]);
            if (items.length === 0) return null;
            return (
              <section key={g.group} className="space-y-3">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-lime-deep">{t(g.group)}</h3>
                {items.map(([label, key]) => (
                  <div key={key}>
                    <h4 className="font-semibold">{t(label)}</h4>
                    <p className="mt-1 whitespace-pre-line">{c[key]}</p>
                  </div>
                ))}
              </section>
            );
          })}
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Link href="/#join" className="btn-dark">{t("Join and contribute")}</Link>
            {onInvest ? (
              <button onClick={onInvest} className="btn-lime">{t("Invest in this project")}</button>
            ) : (
              <Link href="/investors" className="btn-lime">{t("Invest in this project")}</Link>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
