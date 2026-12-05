"use client";

import { Authed } from "@/components/app/AppShell";
import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { Avatar, Empty, ErrorBox, Field, Loading, Modal, PageHeader, Pills, Tabs } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { ago, ALL_SKILLS, longDate, pct, pts } from "@/lib/format";
import { useNow, usePaged, useQueryParam, useResource } from "@/lib/hooks";
import type { Activity } from "@/lib/types";
import { Documents, Marketplace, ToolsLibrary } from "./Library";

type Tab = "activity" | "proposals" | "help" | "kudos" | "marketplace" | "tools" | "documents";

export default function Page() {
  return (
    <Authed>
      <CommunityPage />
    </Authed>
  );
}

function CommunityPage() {
  const [tab, setTab] = useQueryParam("tab", "activity");
  const counts = useResource(api.communityCounts);
  const toSign = useResource(api.documentsToSign);
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Cooperative" title="Community" />
      <Tabs<Tab>
        tabs={[
          { id: "activity", label: "Activity" },
          { id: "proposals", label: "Proposals", count: counts.data?.proposals },
          { id: "help", label: "Help requests", count: counts.data?.help },
          { id: "kudos", label: "Kudos" },
          { id: "marketplace", label: "Marketplace" },
          { id: "tools", label: "Tools library" },
          { id: "documents", label: "Documents", count: toSign.data?.count || undefined },
        ]}
        value={tab as Tab}
        onChange={setTab}
      />
      <div className="mt-6">
        {tab === "proposals" ? (
          <Proposals onChange={() => void counts.reload()} />
        ) : tab === "help" ? (
          <Help onChange={() => void counts.reload()} />
        ) : tab === "kudos" ? (
          <KudosTab />
        ) : tab === "marketplace" ? (
          <Marketplace />
        ) : tab === "tools" ? (
          <ToolsLibrary />
        ) : tab === "documents" ? (
          <Documents onChange={() => void toSign.reload()} />
        ) : (
          <ActivityFeed />
        )}
      </div>
    </div>
  );
}

const KIND_TAG: Record<Activity["kind"], string> = { milestone: "MS", member: "MB", vote: "VT", startup: "ST" };

function ActivityFeed() {
  const [kind, setKind] = useState("");
  const now = useNow();
  const fetcher = useCallback((offset: number, limit: number) => api.activity(kind || undefined, offset, limit), [kind]);
  const { data, error, reload, loader } = usePaged(fetcher);
  return (
    <>
      <Pills
        options={[
          { id: "", label: "All" },
          { id: "milestone", label: "Milestones" },
          { id: "member", label: "Members" },
          { id: "vote", label: "Votes" },
          { id: "startup", label: "Startups" },
        ]}
        value={kind}
        onChange={setKind}
      />
      <div className="card mt-4 divide-y divide-line">
        {error && <div className="p-4"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
        {!data && !error && <Loading />}
        {data?.length === 0 && <p className="p-6 text-center text-sm text-muted">Nothing here yet.</p>}
        {data?.map((a) => (
          <div key={a.id} className="flex items-center gap-4 px-5 py-4">
            <Avatar initials={a.actorInitials ?? KIND_TAG[a.kind]} dark={a.kind === "milestone"} />
            <div className="min-w-0 flex-1">
              <p className="text-sm">{a.text}</p>
              <p className="mt-0.5 text-xs text-muted">{now ? ago(a.createdAt, now) : ""}</p>
            </div>
            {a.href && a.linkLabel && (
              <Link href={a.href} className="btn-line px-3 py-1 text-xs">{a.linkLabel}</Link>
            )}
          </div>
        ))}
      </div>
      <LoadMore {...loader} noun="updates" />
    </>
  );
}

function Proposals({ onChange }: { onChange: () => void }) {
  const me = useSession();
  const { data, error, reload, loader, extra } = usePaged(api.proposals, 10);
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const vote = (id: string, inFavour: boolean) => {
    setActionError(null);
    api.voteProposal(id, inFavour).then(
      () => Promise.all([reload(), onChange()]),
      (e: Error) => setActionError(e.message),
    );
  };

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.createProposal({ title: String(f.get("title")), body: String(f.get("body")), days: Number(f.get("days")) });
      setOpen(false);
      await reload();
      onChange();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Votes are weighted by lifetime points; your vote counts <strong className="text-ink">{pct(extra?.yourWeight ?? 0)}</strong> of all points.
        </p>
        {me.role !== "observer" && <button onClick={() => setOpen(true)} className="btn-dark">+ New proposal</button>}
      </div>
      {actionError && <div className="mb-3"><ErrorBox error={actionError} /></div>}
      <div className="space-y-3">
        {data.map((p) => (
          <article key={p.id} className="card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold">{p.title}</h3>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  p.open ? "bg-paper" : p.outcome === "passed" ? "bg-lime" : "bg-alert text-alert-ink"
                }`}
              >
                {p.open ? "Open" : p.outcome === "passed" ? "Passed" : "Rejected"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Proposed by {p.createdByName} · Voting {p.open ? "closes" : "closed"} {longDate(p.closesAt)}
            </p>
            <p className="mt-3 text-sm">{p.body}</p>
            <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full bg-paper" role="img" aria-label={`For ${pct(p.forShare, 0)}, against ${pct(p.againstShare, 0)}`}>
              <span className="bg-lime-deep" style={{ width: `${p.forShare * 100}%` }} />
              <span className="bg-alert-ink" style={{ width: `${p.againstShare * 100}%` }} />
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">
              For {pct(p.forShare, 0)} · Against {pct(p.againstShare, 0)} · {p.voters} members voted · {pct(p.turnout, 0)} of all points
            </p>
            {p.open && me.role !== "observer" && (
              <div className="mt-4 flex items-center gap-2">
                <button onClick={() => vote(p.id, true)} className={p.yourVote === true ? "btn-dark py-1.5" : "btn-line py-1.5"}>For</button>
                <button onClick={() => vote(p.id, false)} className={p.yourVote === false ? "btn-dark py-1.5" : "btn-line py-1.5"}>Against</button>
                {p.yourVote !== null && <span className="text-xs text-muted">You voted {p.yourVote ? "for" : "against"}.</span>}
              </div>
            )}
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="proposals" />
      <Modal open={open} onClose={() => setOpen(false)} title="New proposal">
        <form onSubmit={create} className="space-y-4">
          <Field label="Title"><input name="title" required maxLength={120} className="input" /></Field>
          <Field label="What should change, and why?"><textarea name="body" required rows={5} maxLength={2000} className="input" /></Field>
          <Field label="Voting open for">
            <select name="days" defaultValue="14" className="input">
              {[7, 14, 21, 30].map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </Field>
          <button className="btn-dark w-full">Open the vote</button>
        </form>
      </Modal>
    </>
  );
}

function Help({ onChange }: { onChange: () => void }) {
  const me = useSession();
  const now = useNow();
  const [matches, setMatches] = useState(false);
  const fetcher = useCallback((offset: number, limit: number) => api.help(matches, offset, limit), [matches]);
  const { data, error, reload, loader } = usePaged(fetcher, 12);
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    fn().then(
      () => Promise.all([reload(), onChange()]),
      (e: Error) => setActionError(e.message),
    );
  };

  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.askHelp({ project: String(f.get("project")), skill: String(f.get("skill")), title: String(f.get("title")), hours: Number(f.get("hours")) });
      setOpen(false);
      await reload();
      onChange();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={matches} onChange={(e) => setMatches(e.target.checked)} className="accent-ink" />
          Matches my skills
        </label>
        {me.myProjects.length > 0 && <button onClick={() => setOpen(true)} className="btn-dark">+ Ask for help</button>}
      </div>
      {actionError && <div className="mb-3"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty>No open help requests{matches ? " for your skills" : ""}.</Empty>}
      <div className="grid gap-3 md:grid-cols-2">
        {data?.map((h) => (
          <article key={h.id} className="card flex flex-col p-5">
            <div className="flex flex-wrap gap-1.5">
              <Link href={`/projects/${h.project.slug}`} className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">{h.project.name}</Link>
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${h.matchesYou ? "bg-lime" : "bg-paper"}`}>{h.skill}</span>
            </div>
            <h3 className="mt-3 font-semibold">{h.title}</h3>
            <p className="mt-1 text-xs text-muted">Asked by {h.askedByYou ? "you" : h.askedBy.name} · {now ? ago(h.createdAt, now) : ""}</p>
            <div className="mt-auto flex items-center justify-between pt-4">
              <span className="font-mono text-sm">{h.hours}h · ≈{pts(h.estimatedPoints)} pts</span>
              {h.status === "open" ? (
                h.askedByYou ? (
                  <span className="text-xs text-muted">Waiting for a helper</span>
                ) : (
                  me.role !== "observer" && <button onClick={() => act(() => api.takeHelp(h.id))} className="btn-lime py-1.5">I&apos;ll help</button>
                )
              ) : h.askedByYou ? (
                <button onClick={() => act(() => api.finishHelp(h.id))} className="btn-dark py-1.5">
                  Mark done · credit {h.helper?.name.split(" ")[0]}
                </button>
              ) : (
                <span className="text-xs text-muted">{h.helpingYou ? "You're helping" : `${h.helper?.name} is helping`}</span>
              )}
            </div>
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="help requests" />
      <Modal open={open} onClose={() => setOpen(false)} title="Ask for help">
        <form onSubmit={ask} className="space-y-4">
          <Field label="Startup">
            <select name="project" className="input">
              {me.myProjects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="What do you need?"><input name="title" required maxLength={200} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Skill">
              <select name="skill" className="input">
                {ALL_SKILLS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Hours">
              <input name="hours" type="number" min={0.5} max={16} step={0.5} defaultValue={2} required className="input" />
            </Field>
          </div>
          <p className="text-xs text-muted">The helper earns points for these hours once you mark it done, even if they&apos;re not on your team.</p>
          <button className="btn-dark w-full">Post request</button>
        </form>
      </Modal>
    </>
  );
}

function KudosTab() {
  const me = useSession();
  const now = useNow();
  const { data, error, reload, loader, extra } = usePaged(api.kudos, 12);
  const members = useResource(useCallback(() => api.members({ status: "current" }), []));
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function give(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.giveKudos({ toId: String(f.get("to")), message: String(f.get("message")), tag: String(f.get("tag")) });
      setOpen(false);
      await reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  return (
    <>
      <div className="mb-4 flex justify-end">
        <button onClick={() => setOpen(true)} className="btn-dark">+ Give kudos</button>
      </div>
      {actionError && <div className="mb-3"><ErrorBox error={actionError} /></div>}
      <div className="grid gap-3 md:grid-cols-2">
        {data.map((k) => (
          <article key={k.id} className="card flex flex-col p-5">
            <p className="text-sm font-semibold">
              {k.from.name} <span className="text-muted">→</span> {k.to.name}
            </p>
            <p className="mt-2">{k.message}</p>
            <div className="mt-auto flex items-center justify-between pt-4">
              <span className="flex items-center gap-2">
                <span className="rounded-md bg-lime-soft px-2 py-0.5 text-xs font-medium">{k.tag}</span>
                <span className="text-xs text-muted">{now ? ago(k.createdAt, now) : ""}</span>
              </span>
              <button
                onClick={() => api.plusOne(k.id).then(reload, (e: Error) => setActionError(e.message))}
                aria-pressed={k.plusOnedByYou}
                className={`rounded-full px-3 py-1 font-mono text-xs ring-1 ${k.plusOnedByYou ? "bg-ink text-lime ring-ink" : "ring-line hover:bg-paper"}`}
              >
                +{k.plusOnes}
              </button>
            </div>
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="kudos" />
      <Modal open={open} onClose={() => setOpen(false)} title="Give kudos">
        <form onSubmit={give} className="space-y-4">
          <Field label="To">
            <select name="to" className="input">
              {members.data?.members.filter((m) => m.id !== me.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Message"><textarea name="message" required rows={3} maxLength={280} className="input" /></Field>
          <Field label="Tag">
            <select name="tag" className="input">
              {(extra?.tags ?? []).map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <button className="btn-dark w-full">Send kudos</button>
        </form>
      </Modal>
    </>
  );
}
