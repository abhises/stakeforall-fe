"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { STAGE_BADGE, STAGE_LABEL, TILE_COLORS, progressOf } from "@/components/public/projectCard";
import { ErrorBox, Loading, Modal } from "@/components/ui";
import { useT } from "@/i18n/client";
import { msg } from "@/i18n/config";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { PublicConcept, PublicProjectCard } from "@/lib/types";

/** Each section shows this many cards until "Show all" is pressed. */
const PREVIEW = 3;

const isOngoing = (p: PublicProjectCard) => p.stage !== "company" && p.stage !== "stopped";

const FILTERS = [
  { id: "all", label: msg("All") },
  { id: "ongoing", label: msg("Ongoing projects") },
  { id: "concept", label: msg("Concept") },
  { id: "company", label: msg("Own company") },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

const fetchAll = () => Promise.all([api.publicStartups(), api.publicConcepts()]);

export function ProjectsList() {
  const t = useT();
  const { data, error, reload } = useResource(fetchAll);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<PublicConcept | null>(null);
  const [projects, concepts] = data ?? [[], []];
  const ongoing = projects.filter(isOngoing);
  const companies = projects.filter((p) => p.stage === "company");
  const counts: Record<Filter, number> = {
    all: projects.length + concepts.length,
    ongoing: ongoing.length,
    concept: concepts.length,
    company: companies.length,
  };
  const stats: [string, number | undefined, boolean?][] = [
    [t("Live projects"), data ? projects.length : undefined, true],
    [t("Concepts"), data ? concepts.length : undefined],
    [t("People on teams"), data ? projects.reduce((a, p) => a + p.teamSize, 0) : undefined],
  ];
  const show = (f: Filter) => filter === "all" || filter === f;

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("Our projects")}</p>
            <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">{t("What we're building right now.")}</h1>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/#join" className="btn-lime px-5 py-3">{t("Join a team")}</Link>
              <Link href="/#join" className="btn rounded-xl px-5 py-3 ring-1 ring-white/30 hover:bg-white/10">{t("Pitch an idea")}</Link>
            </div>
          </div>
          <div>
            <p className="text-lg leading-relaxed text-white/70">
              {t("Every project starts as a pitch, gets a small team and 6 months to prove itself. Follow along, join a team, or back one as an investor.")}
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-4">
              {stats.map(([label, value, lime]) => (
                <div key={label} className="border-t border-white/15 pt-3">
                  <dt className="text-xs text-white/55">{label}</dt>
                  <dd className={`mt-1 font-mono text-2xl ${lime ? "text-lime" : ""}`}>{value ?? "–"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("Filter projects")}>
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${on ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
              >
                {t(f.label)} <span className={on ? "text-lime" : "text-muted"}>{data ? counts[f.id] : ""}</span>
              </button>
            );
          })}
        </div>

        {error && <div className="mt-8"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
        {!data && !error && <Loading />}
        {data && counts[filter] === 0 && (
          <div className="mt-8 rounded-2xl bg-paper p-10 text-center">
            <p className="text-lg font-semibold">{counts.all === 0 ? t("The first teams are forming now.") : t("No projects here right now.")}</p>
            <p className="mt-2 text-muted">
              {counts.all === 0 ? t("Projects show up here as soon as a pitch gets its team. Join to pitch one or to join a team.") : t("Try another filter.")}
            </p>
          </div>
        )}

        {data && show("ongoing") && ongoing.length > 0 && (
          <Group
            title={t("Ongoing projects")}
            note={t("Teams working toward their first milestone.")}
            more={t("Show all ongoing projects")}
            items={ongoing}
            render={(p) => <ProjectCard key={p.slug} p={p} tile={TILE_COLORS[projects.indexOf(p) % TILE_COLORS.length]!} />}
          />
        )}
        {data && show("concept") && concepts.length > 0 && (
          <Group
            title={t("Concepts")}
            note={t("Pitched ideas. Each one starts once {n} members join.", { n: concepts[0]!.target })}
            more={t("Show all concepts")}
            items={concepts}
            render={(c, i) => <ConceptCard key={c.id} c={c} tile={TILE_COLORS[(i + 1) % TILE_COLORS.length]!} onOpen={() => setOpen(c)} />}
          />
        )}
        {data && show("company") && companies.length > 0 && (
          <Group
            title={t("Own company")}
            note={t("Startups that grew into their own company.")}
            more={t("Show all companies")}
            items={companies}
            render={(p) => <ProjectCard key={p.slug} p={p} tile={TILE_COLORS[projects.indexOf(p) % TILE_COLORS.length]!} />}
          />
        )}
      </section>

      <ConceptModal concept={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Group<T>({ title, note, more, items, render }: { title: string; note: string; more: string; items: T[]; render: (item: T, i: number) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, PREVIEW);
  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm text-muted">{note}</p>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{shown.map(render)}</div>
      {!all && items.length > PREVIEW && (
        <div className="mt-6 text-center">
          <button onClick={() => setAll(true)} className="btn-line px-6">{more}</button>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ p, tile }: { p: PublicProjectCard; tile: string }) {
  const t = useT();
  const progress = progressOf(p, t);
  return (
    <article className="card flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${tile}`} aria-hidden>
            {p.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-xl font-bold">{p.name}</h3>
            {p.websiteUrl && (
              <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-muted underline underline-offset-4 hover:text-ink">
                {hostOf(p.websiteUrl)} ↗
              </a>
            )}
          </div>
        </div>
        <span className={`shrink-0 rounded-md px-2 py-1 font-mono text-[11px] ${STAGE_BADGE[p.stage]}`}>{t(STAGE_LABEL[p.stage])}</span>
      </div>
      <p className="mt-4 line-clamp-3 text-[15px] text-ink/80">{p.description || p.tagline}</p>
      <div className="mt-5">
        <div className="flex justify-between text-xs">
          <span className="text-muted">{progress.label}</span>
          {progress.pct !== null && <span className="font-mono font-semibold">{progress.pct}%</span>}
        </div>
        {progress.pct !== null && (
          <div className="mt-2 h-2 rounded-full bg-paper">
            <div className="h-2 rounded-full bg-ink" style={{ width: `${progress.pct}%` }} />
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">
        {t("Team of {n}", { n: p.teamSize })}
        {p.milestone && <> · {t("Milestone: {milestone}", { milestone: p.milestone })}</>}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Link href={`/s/${p.slug}`} className="btn-dark py-2">{t("View project")}</Link>
        <Link href="/investors" className="btn-lime py-2">{t("Invest in this project")}</Link>
      </div>
    </article>
  );
}

function ConceptCard({ c, tile, onOpen }: { c: PublicConcept; tile: string; onOpen: () => void }) {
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
          <a href={c.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-line py-2">{t("Show prototype")}</a>
        )}
        <Link href="/investors" className="btn-lime col-span-2 py-2">{t("Invest in this project")}</Link>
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

function ConceptModal({ concept, onClose }: { concept: PublicConcept | null; onClose: () => void }) {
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
            <Link href="/investors" className="btn-lime">{t("Invest in this project")}</Link>
          </div>
        </div>
      )}
    </Modal>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}
