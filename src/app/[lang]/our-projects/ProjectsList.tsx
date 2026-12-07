"use client";

import Link from "next/link";
import { useState } from "react";
import { STAGE_BADGE, STAGE_LABEL, TILE_COLORS, progressOf } from "@/components/public/projectCard";
import { ErrorBox, Loading } from "@/components/ui";
import { useT } from "@/i18n/client";
import { msg } from "@/i18n/config";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { PublicProjectCard } from "@/lib/types";

const FILTERS: { id: string; label: string; match: (p: PublicProjectCard) => boolean }[] = [
  { id: "all", label: msg("All"), match: () => true },
  { id: "sprint", label: msg("In sprint"), match: (p) => p.stage === "sprint" || p.stage === "continuing" },
  { id: "vote", label: msg("Up for vote"), match: (p) => p.stage === "vote" },
  { id: "company", label: msg("Own company"), match: (p) => p.stage === "company" },
];

export function ProjectsList() {
  const t = useT();
  const { data, error, reload } = useResource(api.publicStartups);
  const [filter, setFilter] = useState("all");
  const projects = data ?? [];
  const shown = projects.filter(FILTERS.find((f) => f.id === filter)!.match);
  const stats: [string, number | undefined, boolean?][] = [
    [t("Live projects"), data ? projects.length : undefined, true],
    [t("People on teams"), data ? projects.reduce((a, p) => a + p.teamSize, 0) : undefined],
    [t("Open roles"), data ? projects.reduce((a, p) => a + p.openRoles, 0) : undefined],
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("Our projects")}</p>
            <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">{t("What we're building right now.")}</h1>
          </div>
          <div>
            <p className="text-lg leading-relaxed text-white/70">
              {t("Every project starts as a pitch, gets a small team and one 6-month sprint to prove itself. Follow along, join a team, or back one as an investor.")}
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
            const count = projects.filter(f.match).length;
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${on ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
              >
                {t(f.label)} <span className={on ? "text-white/60" : "text-muted"}>{data ? count : ""}</span>
              </button>
            );
          })}
        </div>

        {error && <div className="mt-8"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
        {!data && !error && <Loading />}
        {data && shown.length === 0 && (
          <div className="mt-8 rounded-2xl bg-paper p-10 text-center">
            <p className="text-lg font-semibold">{projects.length === 0 ? t("The first teams are forming now.") : t("No projects here right now.")}</p>
            <p className="mt-2 text-muted">
              {projects.length === 0 ? t("Projects show up here as soon as a pitch gets its team. Join to pitch one or to join a team.") : t("Try another filter.")}
            </p>
          </div>
        )}
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <ProjectCard key={p.slug} p={p} tile={TILE_COLORS[projects.indexOf(p) % TILE_COLORS.length]!} />
          ))}
        </div>
      </section>
    </>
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
            <h2 className="truncate text-xl font-bold">{p.name}</h2>
            {p.description && <p className="line-clamp-2 text-sm text-muted">{p.tagline}</p>}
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
        {p.openRoles > 0 && (
          <Link href={`/s/${p.slug}#roles`} className="btn rounded-xl bg-lime-soft px-3 py-2 text-sm">
            {p.openRoles === 1 ? t("1 open role") : t("{n} open roles", { n: p.openRoles })}
          </Link>
        )}
      </div>
    </article>
  );
}
