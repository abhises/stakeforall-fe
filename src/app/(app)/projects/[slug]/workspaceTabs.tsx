"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, Field, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { today } from "@/lib/format";
import type { ProjectDetail, Workspace } from "@/lib/types";
import { FilterPill, RowMenu } from "./tasks";

/** Runs a change, then reloads the tab's data. Errors show on the page. */
type Act = (fn: () => Promise<unknown>) => Promise<void>;
type Props = { p: ProjectDetail; w: Workspace; meId: string; canEdit: boolean; act: Act };

const badge = "inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap";
const grey = `${badge} bg-paper text-ink/80 ring-1 ring-line`;
const green = grey; // the design keeps every status badge grey

function Card({ title, meta, actions, children, footer }: { title: string; meta?: ReactNode; actions?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {meta}
          {actions}
        </div>
      </div>
      {children}
      {footer && <p className="border-t border-line px-4 py-2.5 text-xs text-muted">{footer}</p>}
    </section>
  );
}

function Empty({ cols, children }: { cols: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="td py-8 text-center text-muted">{children}</td>
    </tr>
  );
}

/** Save / Cancel (and Delete when editing) under each pop-up form. */
function FormButtons({ busy, label, onCancel, onDelete }: { busy: boolean; label: string; onCancel: () => void; onDelete?: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {onDelete &&
        (sure ? (
          <span className="flex items-center gap-1 rounded-lg bg-alert px-2 py-1 text-xs text-alert-ink">
            Delete for good?
            <button type="button" onClick={onDelete} className="rounded bg-alert-ink px-2 py-0.5 font-semibold text-white">Delete</button>
            <button type="button" onClick={() => setSure(false)} className="px-1 font-semibold">Keep</button>
          </span>
        ) : (
          <button type="button" onClick={() => setSure(true)} className="text-xs font-semibold text-alert-ink hover:underline">Delete</button>
        ))}
      <span className="flex-1" />
      <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
      <button disabled={busy} className="btn-dark">{busy ? "Saving…" : label}</button>
    </div>
  );
}

/** A pop-up form: submit runs the save, then closes; an error stays in the form. */
function useFormModal() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = (fn: (f: FormData) => Promise<unknown>, done: () => void) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn(new FormData(e.currentTarget));
      done();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, submit };
}

/** "8 Dec 2026", as in the design. */
const dayDate = (d: string) => new Date(d.length === 10 ? `${d}T00:00:00Z` : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: d.length === 10 || d.endsWith("T00:00:00.000Z") ? "UTC" : undefined });
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase();

// ---------- Experiments ----------

type Experiment = Workspace["experiments"][number];
const finished = (x: Experiment) => x.status !== "running";

export function ExperimentsTab({ p, w, meId, canEdit, act }: Props) {
  const [filter, setFilter] = useState<"all" | "running" | "finished">("all");
  const [editing, setEditing] = useState<Experiment | "new" | null>(null);
  const count = (f: typeof filter) => (f === "all" ? w.experiments.length : w.experiments.filter((x) => (f === "running" ? !finished(x) : finished(x))).length);
  const shown = w.experiments.filter((x) => filter === "all" || (filter === "running" ? !finished(x) : finished(x)));
  return (
    <Card
      title="Experiments"
      meta={(["all", "running", "finished"] as const).map((f) => (
        <FilterPill key={f} on={filter === f} onClick={() => setFilter(f)}>
          {f === "all" ? "All" : f === "running" ? "Running" : "Finished"} · {count(f)}
        </FilterPill>
      ))}
      actions={canEdit && <button onClick={() => setEditing("new")} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add experiment</button>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Experiment</th>
              <th className="th">Hypothesis</th>
              <th className="th">Owner</th>
              <th className="th">Started</th>
              <th className="th">Result</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => (
              <tr key={x.id} onClick={() => canEdit && setEditing(x)} className={canEdit ? "cursor-pointer hover:bg-paper/60" : ""}>
                <td className="td font-semibold">{x.title}</td>
                <td className="td text-ink/80">{x.belief}</td>
                <td className="td whitespace-nowrap">{x.owner.name}</td>
                <td className="td whitespace-nowrap">{dayDate(x.startedOn ?? x.createdAt)}</td>
                <td className="td">
                  <span className={finished(x) ? grey : green}>{finished(x) ? "Finished" : "Running"}</span>
                  {x.learned && <p className="mt-1 max-w-56 text-xs text-muted">{x.learned}</p>}
                </td>
              </tr>
            ))}
            {shown.length === 0 && <Empty cols={5}>{w.experiments.length === 0 ? "No experiments yet. Test one idea at a time." : "No experiments with this status."}</Empty>}
          </tbody>
        </table>
      </div>
      <ExperimentModal p={p} meId={meId} editing={editing} act={act} onClose={() => setEditing(null)} />
    </Card>
  );
}

function ExperimentModal({ p, meId, editing, act, onClose }: { p: ProjectDetail; meId: string; editing: Experiment | "new" | null; act: Act; onClose: () => void }) {
  const { busy, error, setError, submit } = useFormModal();
  const x = editing && editing !== "new" ? editing : null;
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <Modal open={!!editing} onClose={close} title={x ? "Edit experiment" : "New experiment"}>
      {editing && (
        <form
          key={x?.id ?? "new"}
          onSubmit={submit((f) => {
            const data = {
              title: str(f, "title"),
              belief: str(f, "belief"),
              ownerId: str(f, "owner"),
              status: str(f, "status") as "running" | "finished",
              startedOn: str(f, "started") || null,
              learned: str(f, "result"),
            };
            return x ? api.updateExperiment(p.slug, x.id, data) : api.addExperiment(p.slug, data);
          }, () => {
            close();
            void act(() => Promise.resolve());
          })}
          className="space-y-3.5"
        >
          <Field label="Experiment name">
            <input name="title" defaultValue={x?.title} required maxLength={120} placeholder="What are you testing?" className="input" />
          </Field>
          <Field label="Hypothesis" hint="Keep it short and measurable.">
            <textarea name="belief" defaultValue={x?.belief} required maxLength={500} rows={3} placeholder="We believe that … will lead to …" className="input" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Owner">
              <select name="owner" defaultValue={x?.owner.id ?? meId} className="input">
                {p.team.map((m) => <option key={m.memberId} value={m.memberId}>{m.memberId === meId ? `${m.name} (me)` : m.name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select name="status" defaultValue={x ? (finished(x) ? "finished" : "running") : "running"} className="input">
                <option value="running">Running</option>
                <option value="finished">Finished</option>
              </select>
            </Field>
            <Field label="Started">
              <input name="started" type="date" defaultValue={(x?.startedOn ?? x?.createdAt ?? today()).slice(0, 10)} max={today()} className="input" />
            </Field>
            <Field label="Result">
              <input name="result" defaultValue={x?.learned} maxLength={500} placeholder="Leave empty while running" className="input" />
            </Field>
          </div>
          {error && <ErrorBox error={error} />}
          <FormButtons
            busy={busy}
            label={x ? "Save experiment" : "Create experiment"}
            onCancel={close}
            onDelete={x ? () => void act(() => api.deleteExperiment(p.slug, x.id)).then(close) : undefined}
          />
        </form>
      )}
    </Modal>
  );
}

// ---------- Roadmap: Now / Next / Later ----------

type Milestone = Workspace["roadmap"][number];
const COLUMNS = [
  ["now", "Now"],
  ["next", "Next"],
  ["later", "Later"],
] as const;

export function RoadmapTab({ p, w, canEdit, act }: Props) {
  const [editing, setEditing] = useState<Milestone | "new" | null>(null);
  const done = w.roadmap.filter((r) => r.doneAt).length;
  return (
    <Card
      title="Roadmap"
      meta={<span className="font-mono text-xs text-muted">{w.roadmap.length} MILESTONES · {done} DONE</span>}
      actions={canEdit && <button onClick={() => setEditing("new")} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add milestone</button>}
    >
      <div className="grid grid-cols-1 gap-3 border-t border-line p-4 md:grid-cols-3">
        {COLUMNS.map(([col, label]) => {
          const items = w.roadmap.filter((r) => r.column === col);
          return (
            <div key={col} className="rounded-xl bg-paper p-3">
              <p className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted">
                <span>{label}</span>
                <span>{items.length}</span>
              </p>
              <ul className="mt-2 space-y-2">
                {items.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => canEdit && setEditing(r)}
                      disabled={!canEdit}
                      className="w-full rounded-lg bg-white p-3 text-left ring-1 ring-line enabled:hover:ring-ink/30"
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold">{r.title}</span>
                        {r.doneAt && <span className={grey}>Done</span>}
                      </span>
                      <span className="mt-1 block font-mono text-[10px] tracking-wider text-muted uppercase">
                        {r.doneAt ? `Done · ${monthLabel(r.doneAt.slice(0, 7))}` : r.target ? `Target · ${monthLabel(r.target)}` : "Idea"}
                      </span>
                    </button>
                  </li>
                ))}
                {items.length === 0 && <li className="rounded-lg border border-dashed border-line p-3 text-center text-xs text-muted">Nothing here yet</li>}
              </ul>
            </div>
          );
        })}
      </div>
      <MilestoneModal p={p} editing={editing} act={act} onClose={() => setEditing(null)} />
    </Card>
  );
}

function MilestoneModal({ p, editing, act, onClose }: { p: ProjectDetail; editing: Milestone | "new" | null; act: Act; onClose: () => void }) {
  const { busy, error, setError, submit } = useFormModal();
  const r = editing && editing !== "new" ? editing : null;
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <Modal open={!!editing} onClose={close} title={r ? "Edit milestone" : "New milestone"}>
      {editing && (
        <form
          key={r?.id ?? "new"}
          onSubmit={submit((f) => {
            const data = { title: str(f, "title"), column: str(f, "column"), target: str(f, "target"), done: f.get("done") === "on" };
            return r ? api.updateRoadmap(p.slug, r.id, data) : api.addRoadmap(p.slug, data);
          }, () => {
            close();
            void act(() => Promise.resolve());
          })}
          className="space-y-3.5"
        >
          <Field label="Milestone">
            <input name="title" defaultValue={r?.title} required maxLength={200} placeholder="e.g. Private beta with 20 websites" className="input" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="When">
              <select name="column" defaultValue={r?.column ?? "next"} className="input">
                {COLUMNS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Target month" hint="Leave empty for an idea.">
              <input name="target" type="month" defaultValue={r?.target} className="input" />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="done" defaultChecked={!!r?.doneAt} /> Done
          </label>
          {error && <ErrorBox error={error} />}
          <FormButtons
            busy={busy}
            label={r ? "Save milestone" : "Add milestone"}
            onCancel={close}
            onDelete={r ? () => void act(() => api.deleteRoadmap(p.slug, r.id)).then(close) : undefined}
          />
        </form>
      )}
    </Modal>
  );
}

// ---------- Documents ----------

type Doc = Workspace["links"][number];
const DOC_TYPES = ["Doc", "PDF", "Sheet", "Slides", "Design", "Notion", "Folder", "Link"];

export function DocumentsTab({ p, w, canEdit, act }: Props) {
  const [editing, setEditing] = useState<Doc | "new" | null>(null);
  return (
    <Card
      title="Documents"
      meta={<span className="font-mono text-xs text-muted">{w.links.length} DOCUMENTS</span>}
      actions={canEdit && <button onClick={() => setEditing("new")} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add document</button>}
      footer="Link Google Docs, Notion pages or any file the team needs. Newest first."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Name</th>
              <th className="th">Type</th>
              <th className="th">Added by</th>
              <th className="th">Updated</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {w.links.map((d) => (
              <tr key={d.id} className="hover:bg-paper/60">
                <td className="td font-medium">
                  <a href={d.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 hover:underline">
                    <span aria-hidden className="text-muted">🗎</span>
                    {d.name}
                  </a>
                </td>
                <td className="td"><span className={grey}>{d.type}</span></td>
                <td className="td whitespace-nowrap">{d.addedBy?.name ?? "–"}</td>
                <td className="td whitespace-nowrap">{dayDate(d.updatedAt)}</td>
                <td className="td text-right whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <a href={d.url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:bg-paper">Open ↗</a>
                    {canEdit && (
                      <RowMenu
                        items={[
                          { label: "Edit", onClick: () => setEditing(d) },
                          { label: "Delete", danger: true, onClick: () => void act(() => api.deleteLink(p.slug, d.id)) },
                        ]}
                      />
                    )}
                  </span>
                </td>
              </tr>
            ))}
            {w.links.length === 0 && <Empty cols={5}>No documents yet. Add the first link.</Empty>}
          </tbody>
        </table>
      </div>
      <DocModal p={p} editing={editing} act={act} onClose={() => setEditing(null)} />
    </Card>
  );
}

function DocModal({ p, editing, act, onClose }: { p: ProjectDetail; editing: Doc | "new" | null; act: Act; onClose: () => void }) {
  const { busy, error, setError, submit } = useFormModal();
  const d = editing && editing !== "new" ? editing : null;
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <Modal open={!!editing} onClose={close} title={d ? "Edit document" : "Add document"}>
      {editing && (
        <form
          key={d?.id ?? "new"}
          onSubmit={submit((f) => {
            const data = { name: str(f, "name"), type: str(f, "type"), url: str(f, "url") };
            return d ? api.updateLink(p.slug, d.id, data) : api.addLink(p.slug, data);
          }, () => {
            close();
            void act(() => Promise.resolve());
          })}
          className="space-y-3.5"
        >
          <Field label="Name">
            <input name="name" defaultValue={d?.name} required maxLength={120} placeholder="e.g. Launch checklist" className="input" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr]">
            <Field label="Type">
              <select name="type" defaultValue={d?.type ?? "Doc"} className="input">
                {[...new Set([...DOC_TYPES, d?.type ?? "Doc"])].map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Link">
              <input name="url" type="url" defaultValue={d?.url} required maxLength={500} placeholder="https://docs.google.com/…" className="input" />
            </Field>
          </div>
          {error && <ErrorBox error={error} />}
          <FormButtons busy={busy} label={d ? "Save document" : "Add document"} onCancel={close} onDelete={d ? () => void act(() => api.deleteLink(p.slug, d.id)).then(close) : undefined} />
        </form>
      )}
    </Modal>
  );
}

// ---------- Customer feedback ----------

type Feedback = Workspace["feedback"][number];
const handled = (f: Feedback) => f.status !== "new";

export function FeedbackTab({ p, w, canEdit, act }: Props) {
  const [filter, setFilter] = useState<"all" | "new" | "handled">("all");
  const [editing, setEditing] = useState<Feedback | "new" | null>(null);
  const count = (f: typeof filter) => (f === "all" ? w.feedback.length : w.feedback.filter((x) => (f === "new" ? !handled(x) : handled(x))).length);
  const shown = w.feedback.filter((x) => filter === "all" || (filter === "new" ? !handled(x) : handled(x)));
  return (
    <Card
      title="Customer feedback"
      meta={(["all", "new", "handled"] as const).map((f) => (
        <FilterPill key={f} on={filter === f} onClick={() => setFilter(f)}>
          {f === "all" ? "All" : f === "new" ? "New" : "Handled"} · {count(f)}
        </FilterPill>
      ))}
      actions={canEdit && <button onClick={() => setEditing("new")} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add feedback</button>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Feedback</th>
              <th className="th">From</th>
              <th className="th">Source</th>
              <th className="th">Date</th>
              <th className="th">Status</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => (
              <tr key={x.id} className="hover:bg-paper/60">
                <td className="td font-semibold">“{x.quote.replace(/^["“]|["”]$/g, "")}”</td>
                <td className="td whitespace-nowrap">{x.source}</td>
                <td className="td whitespace-nowrap">{x.channel}</td>
                <td className="td whitespace-nowrap">{dayDate(x.receivedOn ?? x.createdAt)}</td>
                <td className="td"><span className={handled(x) ? grey : green}>{handled(x) ? "Handled" : "New"}</span></td>
                <td className="td text-right whitespace-nowrap">
                  {canEdit && (
                    <RowMenu
                      items={[
                        handled(x)
                          ? { label: "Mark as new", onClick: () => void act(() => api.updateFeedback(p.slug, x.id, { status: "new" })) }
                          : { label: "Mark handled", onClick: () => void act(() => api.updateFeedback(p.slug, x.id, { status: "handled" })) },
                        !handled(x) && { label: "Make it a task", onClick: () => void act(() => api.feedbackAction(p.slug, x.id, "make_task")) },
                        { label: "Edit", onClick: () => setEditing(x) },
                        { label: "Delete", danger: true, onClick: () => void act(() => api.deleteFeedback(p.slug, x.id)) },
                      ]}
                    />
                  )}
                </td>
              </tr>
            ))}
            {shown.length === 0 && <Empty cols={6}>{w.feedback.length === 0 ? "No feedback yet. Add what customers tell you." : "No feedback with this status."}</Empty>}
          </tbody>
        </table>
      </div>
      <FeedbackModal p={p} editing={editing} act={act} onClose={() => setEditing(null)} />
    </Card>
  );
}

function FeedbackModal({ p, editing, act, onClose }: { p: ProjectDetail; editing: Feedback | "new" | null; act: Act; onClose: () => void }) {
  const { busy, error, setError, submit } = useFormModal();
  const x = editing && editing !== "new" ? editing : null;
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <Modal open={!!editing} onClose={close} title={x ? "Edit feedback" : "New feedback"}>
      {editing && (
        <form
          key={x?.id ?? "new"}
          onSubmit={submit((f) => {
            const data = {
              quote: str(f, "quote"),
              source: str(f, "from"),
              channel: str(f, "source"),
              receivedOn: str(f, "date") || null,
              status: str(f, "status") as "new" | "handled",
            };
            return x ? api.updateFeedback(p.slug, x.id, data) : api.addFeedback(p.slug, data);
          }, () => {
            close();
            void act(() => Promise.resolve());
          })}
          className="space-y-3.5"
        >
          <Field label="What did they say?">
            <textarea name="quote" defaultValue={x?.quote} required maxLength={500} rows={3} placeholder="I would pay for this if I could…" className="input" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="From">
              <input name="from" defaultValue={x?.source} required maxLength={60} placeholder="e.g. Beta user" className="input" />
            </Field>
            <Field label="Source">
              <input name="source" list="feedback-sources" defaultValue={x?.channel ?? "Email"} required maxLength={60} className="input" />
              <datalist id="feedback-sources">
                {["Email", "Discord", "Reddit", "Call", "Survey", "In person"].map((s) => <option key={s} value={s} />)}
              </datalist>
            </Field>
            <Field label="Date">
              <input name="date" type="date" defaultValue={(x?.receivedOn ?? x?.createdAt ?? today()).slice(0, 10)} max={today()} className="input" />
            </Field>
            <Field label="Status">
              <select name="status" defaultValue={x && handled(x) ? "handled" : "new"} className="input">
                <option value="new">New</option>
                <option value="handled">Handled</option>
              </select>
            </Field>
          </div>
          {error && <ErrorBox error={error} />}
          <FormButtons busy={busy} label={x ? "Save feedback" : "Add feedback"} onCancel={close} onDelete={x ? () => void act(() => api.deleteFeedback(p.slug, x.id)).then(close) : undefined} />
        </form>
      )}
    </Modal>
  );
}
