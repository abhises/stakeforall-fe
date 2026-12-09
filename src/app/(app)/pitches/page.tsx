"use client";

import { Authed } from "@/components/app/AppShell";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Avatar, Empty, ErrorBox, Loading, Modal, PageHeader, Segments, Tabs } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { ago } from "@/lib/format";
import { useNow, usePaged, useQueryParam } from "@/lib/hooks";
import type { Pitch } from "@/lib/types";
import { PitchForm } from "./PitchForm";

type Tab = "board" | "matched" | "bring";

export default function Page() {
  return (
    <Authed>
      <PitchesPage />
    </Authed>
  );
}

function PitchesPage() {
  const [tab, setTab] = useQueryParam("tab", "board");
  const [sort, setSort] = useState("new");
  const [newOpen, setNewOpen] = useState(false);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="New ideas" title="Pitch board" actions={<button onClick={() => setNewOpen(true)} className="btn-dark">+ New pitch</button>} />
      <Tabs<Tab>
        tabs={[
          { id: "board", label: "Pitch board" },
          { id: "matched", label: "Matched for you" },
          { id: "bring", label: "Bring your startup" },
        ]}
        value={tab as Tab}
        onChange={setTab}
      />
      {tab === "bring" ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="text-2xl font-bold">Short on time or people?</h2>
            <p className="mt-2 text-muted">
              Put your existing startup on the board. Once 5 members with at least 2 different skills are interested, it becomes a project with its own sprint, and you keep earning from it.
            </p>
          </div>
          <div className="card p-6">
            <PitchForm startup />
          </div>
        </div>
      ) : (
        <>
          <div className="my-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              A pitch becomes a project once <strong className="text-ink">5 people</strong> covering at least <strong className="text-ink">2 skills</strong> say they&apos;re interested.
            </p>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-40 bg-white py-1.5" aria-label="Sort">
              <option value="new">Newest</option>
              <option value="votes">Most votes</option>
              <option value="interest">Most interest</option>
            </select>
          </div>
          <PitchList sort={sort} matched={tab === "matched"} />
        </>
      )}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New pitch">
        <PitchForm onCancel={() => setNewOpen(false)} />
      </Modal>
    </div>
  );
}

function PitchList({ sort, matched }: { sort: string; matched: boolean }) {
  const fetcher = useCallback((offset: number, limit: number) => api.pitches(sort, matched, offset, limit), [sort, matched]);
  const { data, error, reload, loader } = usePaged(fetcher, 10);
  const now = useNow();
  const [actionError, setActionError] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    fn().then(reload, (e: Error) => setActionError(e.message));
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  if (data.length === 0) return <Empty>{matched ? "No open pitches need your skills right now." : "No open pitches yet. Be the first."}</Empty>;
  return (
    <div className="space-y-3">
      {actionError && <ErrorBox error={actionError} />}
      {data.map((p) => (
        <PitchCard key={p.id} p={p} now={now} onVote={() => act(() => api.votePitch(p.id))} onInterest={() => act(() => api.interest(p.id))} />
      ))}
      <LoadMore {...loader} noun="pitches" />
    </div>
  );
}

function PitchCard({ p, now, onVote, onInterest }: { p: Pitch; now: number | null; onVote: () => void; onInterest: () => void }) {
  const r = p.readiness;
  return (
    <article className="card flex gap-5 p-5">
      <button
        onClick={onVote}
        aria-pressed={p.votedByYou}
        aria-label={`Upvote ${p.title}`}
        className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl ring-1 transition-colors ${
          p.votedByYou ? "bg-ink text-lime ring-ink" : "bg-white ring-line hover:bg-paper"
        }`}
      >
        <span aria-hidden>▲</span>
        <span className="font-mono text-sm font-semibold">{p.votes}</span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/pitches/${p.id}`} className="text-lg font-bold hover:underline">{p.title}</Link>
          {r.ready && <span className="rounded-md bg-lime px-2 py-0.5 text-xs font-semibold">Ready to become a project</span>}
        </div>
        {p.summary && <p className="mt-1 text-sm text-muted">{p.summary}</p>}
        {p.prototypeUrl && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Prototype: </span>
            <a href={p.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-4 hover:text-lime-deep">
              {p.prototypeUrl}
            </a>
          </p>
        )}
        {p.needs.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">Needs</span>
          {p.needs.map((n) => (
            <span key={n.skill} className={`rounded-md px-2 py-0.5 text-xs font-medium ${n.matchesYou ? "bg-lime" : "bg-paper"}`} title={n.matchesYou ? "Matches your skills" : undefined}>
              {n.matchesYou && "✓ "}{n.skill}
            </span>
          ))}
        </div>}
        <p className="mt-3 text-xs text-muted">
          Pitched by {p.pitchedBy.name} · {now ? ago(p.createdAt, now) : ""} · {p.comments} comment{p.comments === 1 ? "" : "s"} ·{" "}
          <Link href={`/pitches/${p.id}`} className="font-semibold text-ink hover:underline">Read the full pitch →</Link>
        </p>
      </div>
      <div className="hidden w-44 shrink-0 sm:block">
        <p className="flex justify-between text-xs">
          <span className="text-muted">Interested</span>
          <span className="font-mono font-semibold">{r.interested}/{r.target}</span>
        </p>
        <div className="mt-1.5">
          <Segments value={Math.min(r.interested, r.target)} total={r.target} tone={r.ready ? "bg-lime-deep" : "bg-ink"} />
        </div>
        <div className="mt-2 flex -space-x-1.5">
          {p.interested.slice(0, 6).map((i) => (
            <Avatar key={i.memberId} initials={i.initials} size="sm" title={`${i.name} · ${i.skill}`} />
          ))}
        </div>
        <button onClick={onInterest} className={`mt-3 w-full ${p.interestedByYou ? "btn-dark" : "btn-line"} py-1.5 text-xs`}>
          {p.interestedByYou ? "✓ You're interested" : "I'm interested"}
        </button>
      </div>
    </article>
  );
}
