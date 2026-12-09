"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { Empty, ErrorBox, Field, Loading, Modal, Pills, StageBadge, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { useQueryParam, useResource } from "@/lib/hooks";
import type { Workspace } from "@/lib/types";

type Tab = "roadmap" | "experiments" | "feedback" | "page";
type Column = Workspace["roadmap"][number]["column"];
const COLUMNS: { id: Column; label: string; hint: string }[] = [
  { id: "now", label: "Now", hint: "This sprint" },
  { id: "next", label: "Next", hint: "Next sprint" },
  { id: "later", label: "Later", hint: "Some day" },
];

const formValues = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  return (k: string) => String(f.get(k) ?? "").trim();
};

export function WorkspaceView({ slug }: { slug: string }) {
  const router = useRouter();
  const me = useSession();
  const fetcher = useCallback(() => api.workspace(slug), [slug]);
  const { data: w, error, reload } = useResource(fetcher);
  const [tab, setTab] = useQueryParam("tab", "roadmap");
  const [actionError, setActionError] = useState<string | null>(null);

  const run = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(
      () => reload(),
      (e: Error) => {
        setActionError(e.message);
        throw e;
      },
    );
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!w) return <Loading />;
  const p = w.project;
  const running = w.experiments.filter((x) => x.status === "running").length;
  const newFeedback = w.feedback.filter((f) => f.status === "new").length;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "roadmap", label: "Roadmap", count: w.roadmap.length },
    { id: "experiments", label: "Experiments", count: w.experiments.length },
    { id: "feedback", label: "Customer feedback", count: w.feedback.length },
    ...(w.viewer.isLead ? [{ id: "page" as Tab, label: "Page & milestone" }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted">
          <Link href="/projects" className="hover:text-ink">Projects</Link> /{" "}
          <Link href={`/projects/${slug}`} className="hover:text-ink">{p.name}</Link> / <span className="text-ink">Workspace</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {me.myProjects.length > 1 && (
            <select
              value={slug}
              onChange={(e) => router.push(`/projects/${e.target.value}/workspace`)}
              className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-line"
              aria-label="Switch startup"
            >
              {me.myProjects.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
            </select>
          )}
          <Link href={`/projects/${slug}`} className="btn-line">Milestones and team</Link>
          {p.isPublic && <a href={`/s/${slug}`} target="_blank" rel="noopener" className="btn-line">Public page</a>}
        </div>
      </div>

      <section className="card flex flex-wrap items-center gap-5 p-6">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-ink text-2xl font-bold text-lime">{p.name[0]}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{p.name} workspace</h1>
            <StageBadge stage={p.stage} />
          </div>
          <p className="mt-1 text-sm text-muted">Sprint {p.sprintNumber} · milestone: {p.milestoneTitle}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm">
            <span className="text-2xl font-semibold">{running}</span> running · <span className="text-2xl font-semibold">{newFeedback}</span> new
          </p>
          <p className="text-xs text-muted">experiments · feedback</p>
        </div>
      </section>

      {!w.viewer.onTeam && (
        <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm text-muted ring-1 ring-line">You can look around. Only the team can change things here.</p>
      )}
      {actionError && <div className="mt-4"><ErrorBox error={actionError} /></div>}

      <div className="mt-6">
        <Tabs tabs={tabs} value={tab as Tab} onChange={setTab} />
      </div>
      <div className="mt-5">
        {tab === "roadmap" && <Roadmap w={w} slug={slug} run={run} />}
        {tab === "experiments" && <Experiments w={w} slug={slug} run={run} />}
        {tab === "feedback" && <Feedback w={w} slug={slug} run={run} />}
        {tab === "page" && w.viewer.isLead && <PageAndMilestone w={w} slug={slug} run={run} />}
      </div>
    </div>
  );
}

type Run = (fn: () => Promise<unknown>) => Promise<unknown>;
type Props = { w: Workspace; slug: string; run: Run };

function Roadmap({ w, slug, run }: Props) {
  const [adding, setAdding] = useState(false);
  const me = useSession();
  const team = w.viewer.onTeam;
  const move = (id: string, column: Column) => void run(() => api.updateRoadmap(slug, id, { column })).catch(() => undefined);

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted">Public items show on the startup&apos;s public page.</p>
        {team && <button onClick={() => setAdding(true)} className="btn-dark">+ Add item</button>}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((c, ci) => {
          const items = w.roadmap.filter((r) => r.column === c.id);
          return (
            <section key={c.id} className="rounded-2xl bg-paper p-3 ring-1 ring-line">
              <h2 className="flex items-baseline justify-between px-1 pb-2">
                <span className="font-bold">{c.label} <span className="font-mono text-xs text-muted">{items.length}</span></span>
                <span className="text-xs text-muted">{c.hint}</span>
              </h2>
              <ul className="space-y-2">
                {items.map((r) => (
                  <li key={r.id} className="rounded-xl bg-white p-3 ring-1 ring-line">
                    <p className="text-sm font-semibold">{r.title}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                      <span className="flex-1">{r.owner ? (r.owner.id === me.id ? "You" : r.owner.name) : "No owner"}</span>
                      <button
                        disabled={!team}
                        onClick={() => void run(() => api.updateRoadmap(slug, r.id, { isPublic: !r.isPublic })).catch(() => undefined)}
                        className={`rounded px-1.5 font-mono text-[10px] ${r.isPublic ? "bg-lime text-ink" : "bg-paper"}`}
                        title={team ? "Toggle public" : undefined}
                      >
                        {r.isPublic ? "PUBLIC" : "PRIVATE"}
                      </button>
                      {team && (
                        <>
                          <button disabled={ci === 0} onClick={() => move(r.id, COLUMNS[ci - 1].id)} className="px-1 disabled:opacity-30" aria-label="Move left">←</button>
                          <button disabled={ci === 2} onClick={() => move(r.id, COLUMNS[ci + 1].id)} className="px-1 disabled:opacity-30" aria-label="Move right">→</button>
                          <button onClick={() => void run(() => api.deleteRoadmap(slug, r.id)).catch(() => undefined)} className="px-1 hover:text-alert-ink" aria-label="Delete">×</button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
                {items.length === 0 && <li className="px-1 py-4 text-center text-xs text-muted">Nothing here yet</li>}
              </ul>
            </section>
          );
        })}
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add a roadmap item">
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            void run(() =>
              api.addRoadmap(slug, { title: get("title"), column: get("column"), ownerId: get("ownerId") || null, isPublic: get("isPublic") === "on" }),
            ).then(() => setAdding(false), () => undefined);
          }}
          className="space-y-3"
        >
          <Field label="What"><input name="title" required maxLength={200} className="input" /></Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="When">
              <select name="column" defaultValue="next" className="input">
                {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Owner">
              <select name="ownerId" defaultValue={me.id} className="input">
                <option value="">No owner</option>
                <option value={me.id}>Me</option>
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublic" className="accent-ink" /> Show on the public page</label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="btn-line">Cancel</button>
            <button className="btn-dark">Add</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

type ExpFilter = "all" | "running" | "worked" | "failed";

function Experiments({ w, slug, run }: Props) {
  const [filter, setFilter] = useState<ExpFilter>("all");
  const [adding, setAdding] = useState(false);
  const [closing, setClosing] = useState<{ id: string; status: "worked" | "failed" } | null>(null);
  const list = w.experiments.filter((x) => filter === "all" || x.status === filter);
  const team = w.viewer.onTeam;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pills
          options={[
            { id: "all", label: "All" },
            { id: "running", label: "Running" },
            { id: "worked", label: "Worked" },
            { id: "failed", label: "Didn't work" },
          ]}
          value={filter}
          onChange={setFilter}
        />
        {team && <button onClick={() => setAdding(true)} className="btn-dark">+ New experiment</button>}
      </div>
      {list.length === 0 && <Empty>No experiments here yet.</Empty>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {list.map((x) => (
          <article key={x.id} className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold">{x.title}</h3>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
                  x.status === "worked" ? "bg-lime" : x.status === "failed" ? "bg-alert text-alert-ink" : "bg-paper ring-1 ring-line"
                }`}
              >
                {x.status === "worked" ? "It worked" : x.status === "failed" ? "Didn't work" : "Running"}
              </span>
            </div>
            <p className="text-xs text-muted">{x.owner.name} · started {shortDate(x.createdAt).toLowerCase()}</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="section-label">We believe</dt><dd>{x.belief}</dd></div>
              <div><dt className="section-label">We test it by</dt><dd>{x.test}</dd></div>
              <div><dt className="section-label">It worked if</dt><dd>{x.success}</dd></div>
              {x.learned && <div><dt className="section-label">Learned</dt><dd className="font-semibold">{x.learned}</dd></div>}
            </dl>
            {team && x.status === "running" && (
              <div className="mt-4 flex gap-2">
                <button onClick={() => setClosing({ id: x.id, status: "worked" })} className="btn-lime py-1.5">It worked</button>
                <button onClick={() => setClosing({ id: x.id, status: "failed" })} className="btn-line py-1.5">It didn&apos;t</button>
              </div>
            )}
          </article>
        ))}
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="New experiment">
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            void run(() => api.addExperiment(slug, { title: get("title"), belief: get("belief"), test: get("test"), success: get("success") })).then(
              () => setAdding(false),
              () => undefined,
            );
          }}
          className="space-y-3"
        >
          <Field label="Name"><input name="title" required maxLength={120} className="input" /></Field>
          <Field label="We believe"><input name="belief" required maxLength={300} className="input" /></Field>
          <Field label="We test it by"><input name="test" required maxLength={300} className="input" /></Field>
          <Field label="It worked if"><input name="success" required maxLength={200} className="input" /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="btn-line">Cancel</button>
            <button className="btn-dark">Start experiment</button>
          </div>
        </form>
      </Modal>
      <Modal open={!!closing} onClose={() => setClosing(null)} title={closing?.status === "worked" ? "It worked: what did you learn?" : "It didn't work: what did you learn?"}>
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            if (!closing) return;
            void run(() => api.experimentResult(slug, closing.id, closing.status, get("learned"))).then(() => setClosing(null), () => undefined);
          }}
          className="space-y-3"
        >
          <Field label="Learned"><textarea name="learned" required maxLength={500} rows={3} className="input" /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClosing(null)} className="btn-line">Cancel</button>
            <button className="btn-dark">Save result</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function Feedback({ w, slug, run }: Props) {
  const tags = [...new Set(w.feedback.map((f) => f.tag).filter(Boolean))];
  const [tag, setTag] = useState("all");
  const [adding, setAdding] = useState(false);
  const list = w.feedback.filter((f) => tag === "all" || f.tag === tag);
  const team = w.viewer.onTeam;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pills options={[{ id: "all", label: "All" }, ...tags.map((t) => ({ id: t, label: t }))]} value={tag} onChange={setTag} />
        {team && <button onClick={() => setAdding(true)} className="btn-dark">+ Add feedback</button>}
      </div>
      {list.length === 0 && <Empty>No customer feedback yet.</Empty>}
      <div className="space-y-3">
        {list.map((f) => (
          <article key={f.id} className="card flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="text-lg">&ldquo;{f.quote}&rdquo;</p>
              <p className="mt-1 text-xs text-muted">
                {f.source} · {f.channel} · {shortDate(f.createdAt).toLowerCase()}
                {f.tag && <span className="chip ml-2">{f.tag}</span>}
                {f.status === "new" && <span className="ml-2 rounded bg-lime px-1.5 font-mono text-[10px] text-ink">NEW</span>}
              </p>
            </div>
            {team && (
              <div className="flex gap-2">
                {f.status === "task_created" ? (
                  <span className="rounded-md bg-paper px-3 py-1.5 text-xs font-semibold text-muted">Task created ✓</span>
                ) : (
                  <button onClick={() => void run(() => api.feedbackAction(slug, f.id, "make_task")).catch(() => undefined)} className="btn-dark py-1.5">Make it a task</button>
                )}
                <button onClick={() => void run(() => api.feedbackAction(slug, f.id, "archive")).catch(() => undefined)} className="btn-line py-1.5">Archive</button>
              </div>
            )}
          </article>
        ))}
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add customer feedback">
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            void run(() => api.addFeedback(slug, { quote: get("quote"), source: get("source") || "Customer", channel: get("channel") || "Email", tag: get("tag") })).then(
              () => setAdding(false),
              () => undefined,
            );
          }}
          className="space-y-3"
        >
          <Field label="What they said"><textarea name="quote" required maxLength={500} rows={3} className="input" /></Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Who"><input name="source" placeholder="Customer" maxLength={60} className="input" /></Field>
            <Field label="Where"><input name="channel" placeholder="Email" maxLength={60} className="input" /></Field>
            <Field label="Tag"><input name="tag" maxLength={40} className="input" list="feedback-tags" /></Field>
          </div>
          <datalist id="feedback-tags">{tags.map((t) => <option key={t} value={t} />)}</datalist>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="btn-line">Cancel</button>
            <button className="btn-dark">Add</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

const PROOF_KINDS = ["Link to live product", "Screenshot", "Signup export", "Invoice or receipt", "Other"];

function PageAndMilestone({ w, slug, run }: Props) {
  const [saved, setSaved] = useState(false);
  const waiting = w.proofs.find((x) => x.status === "waiting");
  const canSendProof = w.project.stage === "sprint" && !waiting;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className="card p-5">
        <h2 className="text-lg font-bold">Submit milestone proof</h2>
        <p className="text-sm text-muted">Hit &quot;{w.project.milestoneTitle}&quot;? Send proof and an admin confirms it.</p>
        {waiting ? (
          <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm ring-1 ring-line">Proof sent {shortDate(waiting.createdAt).toLowerCase()}. Waiting for an admin.</p>
        ) : canSendProof ? (
          <form
            onSubmit={(e) => {
              const get = formValues(e);
              const form = e.currentTarget;
              void run(() => api.sendProof(slug, { kind: get("kind"), url: get("url"), note: get("note") })).then(() => form.reset(), () => undefined);
            }}
            className="mt-4 space-y-3"
          >
            <Field label="Proof">
              <select name="kind" className="input">{PROOF_KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            </Field>
            <Field label="Link (optional)"><input name="url" type="url" maxLength={500} className="input" /></Field>
            <Field label="Note"><textarea name="note" required maxLength={500} rows={3} className="input" /></Field>
            <button className="btn-lime">Send proof</button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted">Proof can be sent during a sprint.</p>
        )}
        {w.proofs.length > 0 && (
          <ul className="mt-5 divide-y divide-line border-t border-line text-sm">
            {w.proofs.map((x) => (
              <li key={x.id} className="flex justify-between gap-3 py-2">
                <span>{x.milestone} <span className="text-muted">· sprint {x.sprintNumber}</span>{x.adminNote && <span className="block text-xs text-muted">{x.adminNote}</span>}</span>
                <span className="text-xs font-semibold">{x.status === "waiting" ? "Waiting" : x.status === "confirmed" ? "Confirmed" : "Sent back"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold">Public page</h2>
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            setSaved(false);
            void run(() => api.updateDetails(slug, { description: get("description"), nextMilestone: get("nextMilestone"), websiteUrl: get("websiteUrl") })).then(() => setSaved(true), () => undefined);
          }}
          className="mt-3 space-y-3"
        >
          <Field label="What we're building"><textarea name="description" defaultValue={w.project.description} maxLength={3000} rows={5} className="input" /></Field>
          <Field label="Next milestone (after this sprint)"><input name="nextMilestone" defaultValue={w.project.nextMilestone} maxLength={200} className="input" /></Field>
          <Field label="Website" hint="The View project button on the public Our projects page opens this site.">
            <input name="websiteUrl" type="url" defaultValue={w.project.websiteUrl} maxLength={300} placeholder="https://…" className="input" />
          </Field>
          <div className="flex items-center gap-3">
            <button className="btn-dark">Save</button>
            {saved && <span className="text-sm text-lime-deep">Saved</span>}
          </div>
        </form>

        <h3 className="mt-6 font-bold">Open roles</h3>
        <ul className="mt-2 space-y-2">
          {w.openRoles.map((r) => (
            <li key={r.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-sm">
              <span><strong>{r.title}</strong> · {r.hoursPerWeek}<span className="block text-xs text-muted">{r.detail}</span></span>
              <button onClick={() => void run(() => api.deleteRole(slug, r.id)).catch(() => undefined)} className="text-xs text-muted underline hover:text-alert-ink">Remove</button>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            const get = formValues(e);
            const form = e.currentTarget;
            void run(() => api.addRole(slug, { title: get("title"), detail: get("detail"), hoursPerWeek: get("hours") })).then(() => form.reset(), () => undefined);
          }}
          className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_7rem_auto]"
        >
          <input name="title" required maxLength={80} placeholder="Role" className="input" aria-label="Role" />
          <input name="detail" required maxLength={200} placeholder="What they'll do" className="input" aria-label="What they'll do" />
          <input name="hours" required maxLength={20} placeholder="5 h/wk" className="input" aria-label="Hours per week" />
          <button className="btn-line">Add</button>
        </form>
      </section>
    </div>
  );
}
