"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Authed } from "@/components/app/AppShell";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useQueryParam, useResource } from "@/lib/hooks";
import type { SearchType } from "@/lib/types";

export default function Page() {
  return (
    <Authed>
      <Search />
    </Authed>
  );
}

const TYPES: { id: SearchType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "members", label: "Members" },
  { id: "startups", label: "Startups" },
  { id: "pitches", label: "Pitches" },
  { id: "documents", label: "Documents" },
  { id: "proposals", label: "Proposals" },
  { id: "help", label: "Help requests" },
  { id: "events", label: "Events" },
  { id: "marketplace", label: "Marketplace" },
  { id: "tools", label: "Tools" },
];
const LABEL = Object.fromEntries(TYPES.map((t) => [t.id, t.label])) as Record<SearchType, string>;
const POPULAR = ["SEO", "Northlane", "design", "agreement", "Emma", "sales"];

function Search() {
  const [q, setQ] = useQueryParam("q", "");
  const [type, setType] = useQueryParam("type", "all");
  const [input, setInput] = useState(q);

  // Search as you type, a moment after the last key press.
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 250);
    return () => clearTimeout(t);
  }, [input, setQ]);

  const debounced = q;
  const fetcher = useCallback(
    () => (debounced ? api.search(debounced, type === "all" ? undefined : (type as SearchType)) : Promise.resolve(null)),
    [debounced, type],
  );
  const { data, error } = useResource(fetcher);
  const pick = (term: string) => setInput(term);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Search" title="Find people, startups, pitches and documents" />
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        autoFocus
        maxLength={100}
        placeholder="Try a skill, a name or a startup"
        aria-label="Search"
        className="input py-3 text-lg"
      />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => setType(t.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${type === t.id ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {!debounced && (
          <section>
            <h2 className="section-label">Popular searches</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {POPULAR.map((p) => <button key={p} onClick={() => pick(p)} className="chip hover:bg-lime-soft">{p}</button>)}
            </div>
          </section>
        )}
        {error && <ErrorBox error={error} />}
        {debounced && !data && !error && <Loading />}
        {data && data.hits.length === 0 && <Empty>Nothing found for &quot;{data.q}&quot;.</Empty>}
        {data && data.hits.length > 0 && (
          <ul className="card divide-y divide-line overflow-hidden">
            {data.hits.map((h) => (
              <li key={`${h.type}-${h.id}`}>
                <Link href={h.href} className="flex items-center gap-4 px-5 py-3.5 hover:bg-paper">
                  <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted">{LABEL[h.type]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{h.title}</span>
                    {h.detail && <span className="block truncate text-sm text-muted">{h.detail}</span>}
                  </span>
                  <span aria-hidden className="text-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
