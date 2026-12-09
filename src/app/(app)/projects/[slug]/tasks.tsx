"use client";

import { Fragment, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, Field, Loading, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { dayDate, hrs } from "@/lib/format";
import type { ProjectDetail, TaskDetail, TaskStatus } from "@/lib/types";

type Task = ProjectDetail["tasks"][number];
type Run = (fn: () => Promise<unknown>) => Promise<void>;

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "Open", in_progress: "In progress", done: "Done", missed: "Dropped" };
const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: "bg-paper text-ink/80 ring-1 ring-line",
  in_progress: "bg-lime-soft text-ink",
  done: "bg-lime-soft/60 text-lime-deep",
  missed: "bg-alert text-alert-ink",
};
export const isArchived = (s: TaskStatus) => s === "done" || s === "missed";

export function StatusPill({ status }: { status: TaskStatus }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

// ---------- links in comments and notes ----------

/** http(s) links, www. addresses and bare domains with a path (serpsupport.com/docs/x). */
const LINK = /(https?:\/\/[^\s<]+[^\s<.,;:!?)"'\]]|www\.[^\s<]+[^\s<.,;:!?)"'\]]|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\/[^\s<]*[^\s<.,;:!?)"'\]])/gi;

/** Text with the links people pasted made clickable (opened in a new tab). Line breaks are kept. */
export function LinkText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const i = m.index ?? 0;
    if (i > last) parts.push(text.slice(last, i));
    const href = /^https?:\/\//i.test(m[0]) ? m[0] : `https://${m[0]}`;
    parts.push(
      <a key={i} href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2 hover:text-lime-deep">
        {m[0]}
      </a>,
    );
    last = i + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <span className="whitespace-pre-wrap">{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</span>;
}

// ---------- Tasks tab ----------

type Filter = "all" | "todo" | "in_progress";

export function TasksTab({ p, canEdit, run, onOpen, onAdd }: { p: ProjectDetail; canEdit: boolean; run: Run; onOpen: (id: string) => void; onAdd: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const active = p.tasks.filter((t) => !isArchived(t.status));
  const count = (f: Filter) => (f === "all" ? active.length : active.filter((t) => t.status === f).length);
  const shown = filter === "all" ? active : active.filter((t) => t.status === filter);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
        <h2 className="text-xl font-bold">Tasks</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "todo", "in_progress"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-line hover:text-ink"}`}
            >
              {f === "all" ? "All" : STATUS_LABEL[f]} · {count(f)}
            </button>
          ))}
          {canEdit && <button onClick={onAdd} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add task</button>}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Task</th>
              <th className="th">Reported by</th>
              <th className="th">Doing it</th>
              <th className="th">Approx.</th>
              <th className="th">Status</th>
              {canEdit && <th className="th" />}
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t.id} className="cursor-pointer hover:bg-paper/60" onClick={() => onOpen(t.id)}>
                <td className="td font-medium">
                  <button className="text-left hover:underline">{t.title}</button>
                  {t.comment && <span className="ml-1.5 text-xs text-muted" title="Has a comment">💬</span>}
                </td>
                <td className="td">{t.reporter?.name ?? "–"}</td>
                <td className={`td ${t.owner ? "" : "text-muted"}`}>{t.owner?.name ?? "Unassigned"}</td>
                <td className="td font-mono text-xs">{t.estimateHours ? `${hrs(t.estimateHours)}h` : "–"}</td>
                <td className="td"><StatusPill status={t.status} /></td>
                {canEdit && (
                  <td className="td text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => void run(() => api.updateTask(p.slug, t.id, { status: "done" }))}
                      title="Mark done and move to the Archive"
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:bg-paper"
                    >
                      Archive
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 6 : 5} className="td py-8 text-center text-muted">
                  {active.length === 0 ? `No open tasks.${canEdit ? " Add the first one." : ""}` : "No tasks with this status."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------- Archive tab ----------

/** Hours a finished task took: what was logged on it, else the estimate. */
const taskHours = (t: Task) => t.loggedHours || t.estimateHours || 0;

export function ArchiveTab({ p, onOpen }: { p: ProjectDetail; onOpen: (id: string) => void }) {
  const done = p.tasks
    .filter((t) => isArchived(t.status))
    .sort((a, b) => (b.doneAt ?? b.createdAt).localeCompare(a.doneAt ?? a.createdAt));
  const total = done.reduce((a, t) => a + taskHours(t), 0);
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
        <h2 className="text-xl font-bold">Archive</h2>
        <span className="font-mono text-xs text-muted">{done.length} DONE · {hrs(total)}H TOTAL</span>
      </div>
      <FinishedTable tasks={done} onOpen={onOpen} reporter />
      <p className="border-t border-line px-5 py-3 text-xs text-muted">Showing all finished tasks, newest first.</p>
    </section>
  );
}

/** Finished tasks: the Archive tab and the Overview's "this week". */
export function FinishedTable({ tasks, onOpen, reporter }: { tasks: Task[]; onOpen: (id: string) => void; reporter?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="th">Task</th>
            {reporter && <th className="th">Reported by</th>}
            <th className="th">Done by</th>
            <th className="th">Hours</th>
            <th className="th">Done on</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id} className="cursor-pointer hover:bg-paper/60" onClick={() => onOpen(t.id)}>
              <td className="td font-medium">
                <button className="text-left hover:underline">{t.title}</button>
                {t.status === "missed" && <span className="ml-2"><StatusPill status="missed" /></span>}
              </td>
              {reporter && <td className="td">{t.reporter?.name ?? "–"}</td>}
              <td className="td">{t.doneBy?.name ?? "–"}</td>
              <td className="td font-mono text-xs">{taskHours(t) ? `${hrs(taskHours(t))}h` : "–"}</td>
              <td className="td whitespace-nowrap">{t.doneAt ? dayDate(t.doneAt) : "–"}</td>
            </tr>
          ))}
          {tasks.length === 0 && (
            <tr>
              <td colSpan={reporter ? 5 : 4} className="td py-8 text-center text-muted">No finished tasks yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ---------- task window ----------

/** The task window: details, comment, history; Edit switches to the form. */
export function TaskModal({
  p,
  taskId,
  meId,
  canEdit,
  run,
  onClose,
}: {
  p: ProjectDetail;
  taskId: string | null;
  meId: string;
  canEdit: boolean;
  run: Run;
  onClose: () => void;
}) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!taskId) return;
    let live = true;
    api.task(p.slug, taskId).then(
      (t) => live && setTask(t),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
    // Reload after every change to the project (p), so the history stays current.
  }, [p, taskId]);

  const close = () => {
    setTask(null);
    setError("");
    setEditing(false);
    onClose();
  };
  const act = (fn: () => Promise<unknown>) => run(fn);

  const archived = task ? isArchived(task.status) : false;
  const canDelete = !!task && canEdit && (task.reporter?.id === meId || p.viewer.isLead);

  return (
    <Modal open={!!taskId} onClose={close} title={editing ? "Edit task" : (task?.title ?? "Task")}>
      {error ? (
        <ErrorBox error={error} />
      ) : !task || task.id !== taskId ? (
        <Loading />
      ) : editing ? (
        <TaskForm
          p={p}
          meId={meId}
          task={task}
          onCancel={() => setEditing(false)}
          onSave={(data) =>
            act(() => api.updateTask(p.slug, task.id, data)).then(() => setEditing(false))
          }
          onDelete={
            canDelete
              ? () => act(() => api.deleteTask(p.slug, task.id)).then(close)
              : undefined
          }
        />
      ) : (
        <div className="-mt-2">
          <StatusPill status={task.status} />
          <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-line py-4 text-sm sm:grid-cols-4">
            <Fact label="Reported by">{task.reporter?.name ?? "–"}</Fact>
            {archived ? (
              <>
                <Fact label="Done by">{task.doneBy?.name ?? task.owner?.name ?? "–"}</Fact>
                <Fact label="Hours">{task.loggedHours || task.estimateHours ? `${hrs(task.loggedHours || task.estimateHours || 0)}h` : "–"}</Fact>
                <Fact label="Done on">{task.doneAt ? dayDate(task.doneAt) : "–"}</Fact>
              </>
            ) : (
              <>
                <Fact label="Doing it">{task.owner?.name ?? <span className="text-muted">Unassigned</span>}</Fact>
                <Fact label="Approx. hours">{task.estimateHours ? `${hrs(task.estimateHours)}h` : "–"}</Fact>
                <Fact label="Logged so far">{hrs(task.loggedHours)}h</Fact>
              </>
            )}
          </dl>
          {task.comment && (
            <>
              <p className="label mt-4">Comment</p>
              <div className="rounded-xl bg-paper p-3 text-sm leading-relaxed">
                <LinkText text={task.comment} />
              </div>
            </>
          )}
          {task.events.length > 0 && (
            <>
              <p className="label mt-4">Activity</p>
              <ul className="space-y-1 text-xs text-muted">
                {task.events.map((e) => (
                  <li key={e.id}>
                    {dayDate(e.createdAt)} · {e.actor?.name ?? "Someone"} {e.text}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {canEdit &&
              (archived ? (
                <button onClick={() => void act(() => api.updateTask(p.slug, task.id, { status: "todo" }))} className="rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-paper">
                  Restore to tasks
                </button>
              ) : (
                <button onClick={() => void act(() => api.updateTask(p.slug, task.id, { status: "done" }))} className="rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ring-line hover:bg-paper">
                  Archive
                </button>
              ))}
            <span className="flex-1" />
            {canEdit && <button onClick={() => setEditing(true)} className="btn-line">Edit task</button>}
            <button onClick={close} className="btn-dark">Close</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5 truncate font-medium">{children}</dd>
    </div>
  );
}

// ---------- new / edit task form ----------

type TaskInput = { title: string; comment: string; ownerId: string | null; reporterId: string | null; estimateHours: number | null; status: TaskStatus };

/** "New task" (no task) or "Edit task". */
export function TaskForm({
  p,
  meId,
  task,
  onSave,
  onCancel,
  onDelete,
}: {
  p: ProjectDetail;
  meId: string;
  task?: TaskDetail;
  onSave: (data: TaskInput) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const people = p.team.map((m) => ({ id: m.memberId, name: m.memberId === meId ? `${m.name} (me)` : m.name }));
  // An admin who isn't on the team can still report a task as themselves.
  if (!people.some((x) => x.id === meId)) people.unshift({ id: meId, name: "Me" });
  const reporter = task?.reporter;
  if (reporter && !people.some((x) => x.id === reporter.id)) people.push({ id: reporter.id, name: reporter.name });
  const statuses: TaskStatus[] = task && isArchived(task.status) ? ["todo", "in_progress", "done", "missed"] : ["todo", "in_progress"];

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const est = String(f.get("estimate") ?? "").trim();
    setBusy(true);
    try {
      await onSave({
        title: String(f.get("title")).trim(),
        comment: String(f.get("comment")).trim(),
        reporterId: String(f.get("reporter")) || null,
        ownerId: String(f.get("owner")) || null,
        estimateHours: est ? Number(est) : null,
        status: String(f.get("status")) as TaskStatus,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Task title">
        <input name="title" defaultValue={task?.title} required maxLength={200} placeholder="What needs doing?" className="input" />
      </Field>
      <Field label="Comment" hint="Links you paste show up as clickable.">
        <textarea name="comment" defaultValue={task?.comment} rows={5} maxLength={5000} placeholder="Add details, notes or links, e.g. https://…" className="input" />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Reported by">
          <select name="reporter" defaultValue={task?.reporter?.id ?? meId} className="input">
            {people.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </Field>
        <Field label="Doing it">
          <select name="owner" defaultValue={task?.owner?.id ?? ""} className="input">
            <option value="">Unassigned</option>
            {p.team.map((m) => <option key={m.memberId} value={m.memberId}>{m.memberId === meId ? `${m.name} (me)` : m.name}</option>)}
          </select>
        </Field>
        <Field label="Approx. hours">
          <input name="estimate" type="number" min={0.5} max={500} step={0.5} defaultValue={task?.estimateHours ?? ""} placeholder="~h" className="input" />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={task?.status ?? "todo"} className="input">
            {statuses.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {onDelete &&
          (confirmDelete ? (
            <span className="flex items-center gap-1 rounded-lg bg-alert px-2 py-1 text-xs text-alert-ink">
              Delete for good?
              <button type="button" onClick={() => void onDelete()} className="rounded bg-alert-ink px-2 py-0.5 font-semibold text-white">Delete</button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="px-2 py-0.5 font-semibold">Keep</button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="text-xs font-semibold text-alert-ink hover:underline">Delete task</button>
          ))}
        <span className="flex-1" />
        <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
        <button disabled={busy} className="btn-dark">{busy ? "Saving…" : task ? "Save task" : "Create task"}</button>
      </div>
    </form>
  );
}
