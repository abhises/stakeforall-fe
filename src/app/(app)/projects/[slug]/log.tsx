"use client";

import { Fragment, useCallback, useState, type ReactNode } from "react";
import { Avatar, ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { ProjectDetail, ProjectLogEntry } from "@/lib/types";
import { Pager, SearchBox, selectCls } from "./tasks";

const PAGE = 15;

const AREAS: [ProjectLogEntry["area"], string][] = [
  ["tasks", "Tasks"],
  ["backlog", "Backlog"],
  ["hours", "Hours"],
  ["team", "Team"],
  ["experiments", "Experiments"],
  ["roadmap", "Roadmap"],
  ["documents", "Documents"],
  ["feedback", "Feedback"],
  ["project", "Project"],
];
const AREA_LABEL = Object.fromEntries(AREAS) as Record<ProjectLogEntry["area"], string>;

const DAYS: [number, string][] = [
  [7, "Last 7 days"],
  [30, "Last 30 days"],
  [90, "Last 90 days"],
  [0, "All time"],
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w[0] === w[0]!.toLowerCase() ? w[0] : w[0]!.toUpperCase()))
    .join("")
    .slice(0, 3);

/** "9 Dec, 10:41" */
const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

/** Renders **bold** parts of a Log line. */
function Line({ text }: { text: string }): ReactNode {
  return text.split("**").map((part, i) => (i % 2 ? <strong key={i} className="font-semibold">{part}</strong> : <Fragment key={i}>{part}</Fragment>));
}

/** The Log tab: every change on the startup, newest first. Written by the server; nobody can edit it. */
export function LogTab({ p }: { p: ProjectDetail }) {
  const [q, setQ] = useState("");
  const [person, setPerson] = useState("");
  const [area, setArea] = useState("");
  const [days, setDays] = useState(7);
  const [changes, setChanges] = useState<"all" | "others">("all");
  const [page, setPage] = useState(1);
  const fetcher = useCallback(
    () => api.projectLog(p.slug, { q: q.trim(), memberId: person, area, days, changes, limit: PAGE, offset: (page - 1) * PAGE }),
    [p.slug, q, person, area, days, changes, page],
  );
  const { data, error } = useResource(fetcher);
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const set = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-3">
        <h2 className="text-lg font-bold">Log</h2>
        {data && (
          <span className="font-mono text-xs text-muted uppercase">
            {data.everything} events · everything that happens in {p.name}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        <SearchBox value={q} onChange={set(setQ)} placeholder="Search the log" />
        <select value={person} onChange={(e) => set(setPerson)(e.target.value)} aria-label="Person" className={selectCls}>
          <option value="">Everyone</option>
          {p.team.map((m) => <option key={m.memberId} value={m.memberId}>{m.name}</option>)}
        </select>
        <select value={area} onChange={(e) => set(setArea)(e.target.value)} aria-label="Area" className={selectCls}>
          <option value="">All areas</option>
          {AREAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={days} onChange={(e) => set(setDays)(Number(e.target.value))} aria-label="Period" className={selectCls}>
          {DAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={changes} onChange={(e) => set(setChanges)(e.target.value as "all" | "others")} aria-label="Changes" className={`${selectCls} sm:min-w-44`}>
          <option value="all">All changes</option>
          <option value="others">Changes to others’ items</option>
        </select>
      </div>
      {error && <div className="px-4 pb-3"><ErrorBox error={error} /></div>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">When</th>
                  <th className="th">Who</th>
                  <th className="th">What happened</th>
                  <th className="th">Area</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id}>
                    <td className="td whitespace-nowrap text-ink/80">{when(e.createdAt)}</td>
                    <td className="td whitespace-nowrap">
                      {e.actor ? (
                        <span className="inline-flex items-center gap-2">
                          <Avatar initials={initials(e.actor.name)} src={e.actor.avatarUrl} size="sm" />
                          {e.actor.name}
                        </span>
                      ) : (
                        <span className="text-muted">Former member</span>
                      )}
                    </td>
                    <td className="td">
                      <Line text={e.text} />
                      {e.itemOwner && (
                        <span className="ml-2 inline-block rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-amber-800 ring-1 ring-amber-200">
                          Item of {e.itemOwner.name}, confirmed
                        </span>
                      )}
                    </td>
                    <td className="td">
                      <span className="inline-block rounded-md bg-paper px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-line">{AREA_LABEL[e.area] ?? e.area}</span>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="td py-8 text-center text-muted">Nothing in the log matches these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pager page={Math.min(page, pages)} pages={pages} onPage={setPage} total={data.total} size={PAGE} noun="newest first" />
          <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
            Every change is logged automatically and can’t be edited. Changes someone makes to another person’s item are marked.
          </p>
        </>
      )}
    </section>
  );
}
