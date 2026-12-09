"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading, Modal, Segments } from "@/components/ui";
import { api } from "@/lib/api";
import { ago } from "@/lib/format";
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
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const router = useRouter();
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(reload, (e: Error) => setActionError(e.message));
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!p) return <Loading />;
  const r = p.readiness;
  // An admin removing someone else's pitch tells the pitcher why.
  const removingOthers = p.pitchedBy.id !== me.id;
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
      <Modal open={deleting} onClose={() => setDeleting(false)} title="Delete this pitch?">
        <p className="text-sm text-muted">
          {p.title} comes off the pitch board, with its votes, interest and comments. This can&apos;t be undone.
        </p>
        {removingOthers && (
          <label className="mt-4 block">
            <span className="label">Feedback for {p.pitchedBy.name}</span>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Why it's being removed, and what would make it work next time."
              className="input mt-1"
            />
            <span className="mt-1 block text-xs text-muted">Sent to {p.pitchedBy.name} as a notification.</span>
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setDeleting(false)} className="btn-line">Cancel</button>
          <button
            disabled={busy || (removingOthers && !feedback.trim())}
            onClick={() => {
              setBusy(true);
              api.deletePitch(p.id, feedback.trim()).then(
                () => router.push("/pitches"),
                (e: Error) => {
                  setBusy(false);
                  setDeleting(false);
                  setActionError(e.message);
                },
              );
            }}
            className="btn rounded-xl bg-alert-ink px-4 py-2 text-white"
          >
            {busy ? "Deleting…" : removingOthers ? "Delete and send feedback" : "Delete pitch"}
          </button>
        </div>
      </Modal>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <article className="card p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight font-bold sm:text-3xl">{p.title}</h1>
              <p className="mt-2 text-xs text-muted">Pitched by {p.pitchedBy.name} · {now ? ago(p.createdAt, now) : ""}</p>
            </div>
            {(p.canEdit || (p.canDelete && p.status !== "converted")) && (
              <div className="flex shrink-0 gap-2">
                {p.canEdit && (
                  <button onClick={() => setEditing(true)} className="btn-line py-1.5">
                    Edit pitch
                  </button>
                )}
                {p.canDelete && p.status !== "converted" && (
                  <button onClick={() => setDeleting(true)} className="btn-line py-1.5 text-alert-ink">
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
          {p.status === "converted" && p.projectSlug ? (
            <Link href={`/projects/${p.projectSlug}`} className="mt-3 inline-block rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-lime">Now a startup →</Link>
          ) : (
            r.ready && <span className="mt-3 inline-block rounded-md bg-lime px-2 py-0.5 text-xs font-semibold">Ready to become a project</span>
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
          {p.canEdit && p.status === "open" && (
            <label className="card flex cursor-pointer items-start gap-3 p-5">
              <input
                type="checkbox"
                checked={p.showOnWebsite}
                onChange={(e) => void act(() => api.updatePitch(p.id, { showOnWebsite: e.target.checked }))}
                className="mt-0.5 size-4 shrink-0 accent-ink"
              />
              <span>
                <span className="block text-sm font-semibold">Share pitch on front page</span>
                <span className="block text-xs text-muted">
                  {p.showOnWebsite ? "Shown under Concepts on the public Our projects page." : "Only members can see it now."}
                </span>
              </span>
            </label>
          )}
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
                {(p.pitchedBy.id !== me.id || me.role === "admin") && (
                  <button onClick={() => void act(() => api.interest(p.id, chosenSkill))} className={`w-full ${p.interestedByYou ? "btn-line" : "btn-lime"}`}>
                    {p.interestedByYou ? "I'm no longer interested" : "I'm interested"}
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * The pitch as one readable column: the short pitch, the prototype link, then each part of the
 * "New pitch" window the pitcher filled in. Older pitches show their free-text pitch.
 */
function PitchDetails({ p }: { p: PitchDetail }) {
  const parts: { group: string; items: [string, string][] }[] = [
    { group: "The idea", items: [["Problem", p.problem], ["Why now", p.whyNow]] },
    { group: "The market", items: [["Competitors / alternatives", p.competitors]] },
    { group: "SWOT", items: [["Strengths", p.strengths], ["Weaknesses", p.weaknesses], ["Opportunities", p.opportunities], ["Threats", p.threats]] },
    { group: "Anything else", items: [["Extra comments", p.extra]] },
  ]
    .map((g) => ({ ...g, items: g.items.filter(([, text]) => text) as [string, string][] }))
    .filter((g) => g.items.length > 0);
  const empty = !p.summary && !p.body && !p.prototypeUrl && parts.length === 0;

  return (
    <div className="mt-6 space-y-6 border-t border-line pt-6 leading-relaxed">
      {empty && <p className="text-muted">No details yet.</p>}
      {p.summary && <p className="text-lg whitespace-pre-line">{p.summary}</p>}
      {p.prototypeUrl && (
        <p>
          <span className="font-semibold">Prototype: </span>
          <a href={p.prototypeUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-4 hover:text-lime-deep">
            {p.prototypeUrl}
          </a>
        </p>
      )}
      {p.body && <div className="whitespace-pre-line">{p.body}</div>}
      {parts.map((g) => (
        <section key={g.group} className="space-y-4">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-lime-deep">{g.group}</h2>
          {g.items.map(([label, text]) => (
            <div key={label}>
              <h3 className="font-semibold">{label}</h3>
              <p className="mt-1 whitespace-pre-line">{text}</p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
