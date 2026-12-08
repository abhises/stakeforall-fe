"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Field, Loading, Modal, Segments } from "@/components/ui";
import { api } from "@/lib/api";
import { ago, MILESTONE_TYPES } from "@/lib/format";
import { useNow, useResource } from "@/lib/hooks";
import type { PitchDetail } from "@/lib/types";
import { PitchForm } from "../PitchForm";

export function PitchView({ id }: { id: string }) {
  const me = useSession();
  const now = useNow();
  const fetcher = useCallback(() => api.pitch(id), [id]);
  const { data: p, error, reload } = useResource(fetcher);
  const [skill, setSkill] = useState("");
  const [comment, setComment] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(reload, (e: Error) => setActionError(e.message));
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!p) return <Loading />;
  const r = p.readiness;
  const chosenSkill = skill || me.skills[0]?.skill || "";

  return (
    <div className="mx-auto max-w-5xl">
      <p className="mb-5 font-mono text-xs text-muted">
        <Link href="/pitches" className="hover:text-ink">Pitch board</Link> / <span className="text-ink">{p.title}</span>
      </p>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit pitch">
        <PitchForm
          pitch={p}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void reload();
          }}
        />
      </Modal>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <article className="card p-7">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{p.title}</h1>
            {p.status === "converted" && p.projectSlug ? (
              <Link href={`/projects/${p.projectSlug}`} className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-lime">Now a startup →</Link>
            ) : (
              r.ready && <span className="rounded-md bg-lime px-2 py-0.5 text-xs font-semibold">Ready to become a project</span>
            )}
          </div>
          {p.summary && <p className="mt-2 text-lg whitespace-pre-line text-muted">{p.summary}</p>}
          <p className="mt-2 text-xs text-muted">Pitched by {p.pitchedBy.name} · {now ? ago(p.createdAt, now) : ""}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {p.needs.map((n) => (
              <span key={n.skill} className={`rounded-md px-2 py-0.5 text-xs font-medium ${n.matchesYou ? "bg-lime" : "bg-paper"}`}>
                {n.matchesYou && "✓ "}{n.skill}
              </span>
            ))}
          </div>
          {p.canEdit && (
            <button onClick={() => setEditing(true)} className="btn-line mt-4 py-1.5">
              Edit pitch
            </button>
          )}
          <PitchDetails p={p} />

          <section className="mt-8 border-t border-line pt-6">
            <h2 className="text-lg font-bold">Comments · {p.comments.length}</h2>
            <ul className="mt-4 space-y-4">
              {p.comments.map((c) => (
                <li key={c.id} className="flex gap-3">
                  <Avatar initials={c.initials} size="sm" />
                  <div>
                    <p className="text-sm"><span className="font-semibold">{c.author}</span> <span className="text-xs text-muted">{now ? ago(c.createdAt, now) : ""}</span></p>
                    <p className="text-sm">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void act(() => api.comment(p.id, comment)).then(() => setComment(""));
              }}
              className="mt-5 flex gap-2"
            >
              <input value={comment} onChange={(e) => setComment(e.target.value)} required maxLength={2000} placeholder="Add a comment" className="input" />
              <button className="btn-dark">Post</button>
            </form>
          </section>
        </article>

        <aside className="space-y-4">
          <div className="card p-5">
            <button
              onClick={() => void act(() => api.votePitch(p.id))}
              disabled={p.status !== "open"}
              className={`w-full ${p.votedByYou ? "btn-dark" : "btn-line"}`}
            >
              ▲ {p.votes} vote{p.votes === 1 ? "" : "s"}
            </button>
            <p className="mt-5 flex justify-between text-sm">
              <span className="text-muted">Interested</span>
              <span className="font-mono font-semibold">{r.interested}/{r.target} · {r.skillFamilies} skills</span>
            </p>
            <div className="mt-2"><Segments value={Math.min(r.interested, r.target)} total={r.target} tone={r.ready ? "bg-lime-deep" : "bg-ink"} /></div>
            <ul className="mt-4 space-y-2">
              {p.interested.map((i) => (
                <li key={i.memberId} className="flex items-center gap-2 text-sm">
                  <Avatar initials={i.initials} size="sm" />
                  <span className="flex-1">{i.name}</span>
                  <span className="text-xs text-muted">{i.skill}</span>
                </li>
              ))}
            </ul>
            {p.status === "open" && me.role !== "observer" && (
              <div className="mt-4 space-y-2 border-t border-line pt-4">
                {!p.interestedByYou && me.skills.length > 1 && (
                  <select value={chosenSkill} onChange={(e) => setSkill(e.target.value)} className="input py-1.5" aria-label="Skill you'd bring">
                    {me.skills.map((s) => <option key={s.skill}>{s.skill}</option>)}
                  </select>
                )}
                {p.pitchedBy.id !== me.id && (
                  <button onClick={() => void act(() => api.interest(p.id, chosenSkill))} className={`w-full ${p.interestedByYou ? "btn-line" : "btn-lime"}`}>
                    {p.interestedByYou ? "I'm no longer interested" : "I'm interested"}
                  </button>
                )}
              </div>
            )}
          </div>
          {p.status === "open" && p.canConvert && <ConvertCard p={p} />}
        </aside>
      </div>
    </div>
  );
}

function ConvertCard({ p }: { p: PitchDetail }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const suggested = p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { slug } = await api.convertPitch(p.id, {
        slug: String(f.get("slug")),
        milestoneType: String(f.get("milestoneType")),
        milestoneTitle: String(f.get("milestoneTitle")),
      });
      await refresh();
      router.push(`/projects/${slug}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`space-y-3 rounded-2xl p-5 ${p.readiness.ready ? "bg-lime" : "bg-white ring-1 ring-line"}`}>
      <p className="font-bold">Start the first sprint</p>
      {!p.readiness.ready && <p className="text-xs text-muted">Unlocks at {p.readiness.target} interested people covering 2+ skills.</p>}
      <Field label="Web address">
        <input name="slug" defaultValue={suggested} required pattern="[a-z0-9\-]{2,40}" className="input" />
      </Field>
      <Field label="Milestone type">
        <select name="milestoneType" className="input">
          {MILESTONE_TYPES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </Field>
      <Field label="Sprint 1 milestone">
        <input name="milestoneTitle" required maxLength={200} placeholder="e.g. 10 paying tutors" className="input" />
      </Field>
      {error && <ErrorBox error={error} />}
      <button disabled={busy || !p.readiness.ready} className="btn-dark w-full">{busy ? "Starting…" : "Make it a startup"}</button>
    </form>
  );
}

/** The structured pitch: only the parts the pitcher filled in. Older pitches show their free-text pitch. */
function PitchDetails({ p }: { p: PitchDetail }) {
  const block = (label: string, text: string) =>
    text && (
      <div key={label}>
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime-deep">{label}</h3>
        <p className="mt-1.5 leading-relaxed whitespace-pre-line">{text}</p>
      </div>
    );
  const swot = [
    ["Strengths", p.strengths],
    ["Weaknesses", p.weaknesses],
    ["Opportunities", p.opportunities],
    ["Threats", p.threats],
  ].filter(([, t]) => t);
  const empty = !p.body && !p.problem && !p.whyNow && !p.prototypeUrl && !p.competitors && swot.length === 0 && !p.extra;

  return (
    <div className="mt-6 space-y-6 border-t border-line pt-6">
      {empty && <p className="text-muted">No details yet.</p>}
      {p.body && <div className="leading-relaxed whitespace-pre-line">{p.body}</div>}
      {(p.problem || p.whyNow) && (
        <div className="grid gap-6 sm:grid-cols-2">
          {block("Problem", p.problem)}
          {block("Why now", p.whyNow)}
        </div>
      )}
      {p.prototypeUrl && (
        <div>
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime-deep">Prototype</h3>
          <a href={p.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1.5 block break-all font-medium underline underline-offset-4 hover:text-lime-deep">
            {p.prototypeUrl}
          </a>
        </div>
      )}
      {block("Competitors / alternatives", p.competitors)}
      {swot.length > 0 && (
        <div>
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime-deep">SWOT</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {swot.map(([label, text]) => (
              <div key={label} className="rounded-xl bg-paper p-4">
                <p className="text-sm font-semibold">{label}</p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">{text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {block("Extra comments", p.extra)}
    </div>
  );
}
