"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBox, Field, Loading, Modal } from "@/components/ui";
import { LANGUAGES } from "@/components/app/LanguagesField";
import { api } from "@/lib/api";
import { ALL_SKILLS, dayDate, hrs, today, weekStartIso } from "@/lib/format";
import type { ProjectDetail, TaskDetail, TaskInput, TaskPriority, TaskStatus } from "@/lib/types";

export type Task = ProjectDetail["tasks"][number];
export type Run = (fn: () => Promise<unknown>) => Promise<void>;

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "Open", in_progress: "In progress", done: "Done", missed: "Dropped" };
const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: "bg-paper text-ink/80 ring-1 ring-line",
  in_progress: "bg-lime-soft text-lime-deep",
  done: "bg-ink text-lime",
  missed: "bg-alert text-alert-ink",
};
export const PRIORITY_LABEL: Record<TaskPriority, string> = { high: "High", medium: "Medium", low: "Low", trivial: "Trivial" };
const PRIORITIES: TaskPriority[] = ["high", "medium", "low", "trivial"];

/** On the Tasks tab or the backlog, not yet archived. */
export const isActive = (t: { archivedAt: string | null }) => !t.archivedAt;

export function StatusPill({ status }: { status: TaskStatus }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

/** High is red; Medium, Low and Trivial are grey. */
export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const tone = priority === "high" ? "bg-alert text-alert-ink" : "bg-paper text-ink/80 ring-1 ring-line";
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone}`}>{PRIORITY_LABEL[priority]}</span>;
}

function Tags({ items, tone = "bg-paper" }: { items: string[]; tone?: string }) {
  if (items.length === 0) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {items.map((s) => (
        <span key={s} className={`rounded px-1.5 py-px text-[10px] font-medium text-ink/75 ${tone}`}>{s}</span>
      ))}
    </span>
  );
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

// ---------- small shared pieces ----------

/** The "⋯" menu on a row. Closes on any click outside. */
export function RowMenu({ items }: { items: ({ label: string; onClick: () => void; danger?: boolean } | false)[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="More actions" aria-expanded={open} className="flex size-7 items-center justify-center rounded-md ring-1 ring-line hover:bg-paper">
        ⋯
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl bg-white py-1 text-left text-sm shadow-lg ring-1 ring-line">
          {items.filter((i) => i !== false).map((i) => (
            <button
              key={i.label}
              type="button"
              onClick={() => {
                setOpen(false);
                i.onClick();
              }}
              className={`block w-full px-3 py-1.5 text-left hover:bg-paper ${i.danger ? "text-alert-ink" : ""}`}
            >
              {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Previous · 1 2 3 · Next under a list. */
export function Pager({ page, pages, onPage, total, size, noun }: { page: number; pages: number; onPage: (p: number) => void; total: number; size: number; noun?: string }) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-muted">
      <span>Showing {from}–{to} of {total}{noun ? ` · ${noun}` : ""}</span>
      {pages > 1 && (
        <span className="flex flex-wrap items-center gap-1">
          <button disabled={page === 1} onClick={() => onPage(page - 1)} className="rounded-md px-2 py-1 font-semibold ring-1 ring-line disabled:opacity-40">Previous</button>
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
            .map((n, i, all) => (
              <Fragment key={n}>
                {i > 0 && n - all[i - 1]! > 1 && <span className="px-1">…</span>}
                <button onClick={() => onPage(n)} aria-current={n === page} className={`min-w-7 rounded-md px-2 py-1 font-semibold ${n === page ? "bg-ink text-white" : "ring-1 ring-line hover:bg-paper"}`}>
                  {n}
                </button>
              </Fragment>
            ))}
          <button disabled={page === pages} onClick={() => onPage(page + 1)} className="rounded-md px-2 py-1 font-semibold ring-1 ring-line disabled:opacity-40">Next</button>
        </span>
      )}
    </div>
  );
}

export function FilterPill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${on ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-line hover:text-ink"}`}>
      {children}
    </button>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block min-w-0 flex-1 basis-56">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted" aria-hidden>⌕</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input py-1.5 pl-8 text-sm" />
    </label>
  );
}

export const selectCls = "input w-auto py-1.5 pr-7 text-sm";

/** Period filters of the archive pages: the first day included, or "" for all time. */
export const PERIODS = [
  ["", "All time"],
  ["week", "This week"],
  ["month", "This month"],
  ["30", "Last 30 days"],
  ["year", "This year"],
] as const;
export type Period = (typeof PERIODS)[number][0];
export function periodStart(p: Period): string {
  const now = new Date();
  if (p === "week") return weekStartIso();
  if (p === "month") return `${now.toISOString().slice(0, 7)}-01`;
  if (p === "year") return `${now.getUTCFullYear()}-01-01`;
  if (p === "30") return new Date(now.getTime() - 30 * 864e5).toISOString().slice(0, 10);
  return "";
}

// ---------- Tasks and Task backlog ----------

type Filter = "all" | "mine" | "todo" | "in_progress" | "done";
const PAGE = 10;

/** Pick up (no one doing it) → Start → Mark done → Archive. */
function mainAction(t: Task, meId: string): { label: string; change: Parameters<typeof api.updateTask>[2] } {
  if (t.status === "done" || t.status === "missed") return { label: "Archive", change: { archived: true } };
  if (!t.owner) return { label: "Pick up", change: { ownerId: meId } };
  if (t.status === "todo") return { label: "Start", change: { status: "in_progress" } };
  return { label: "Mark done", change: { status: "done" } };
}

export function TaskList({
  p,
  mode,
  meId,
  canEdit,
  canDelete,
  run,
  onOpen,
  onEdit,
  onAdd,
}: {
  p: ProjectDetail;
  mode: "tasks" | "backlog";
  meId: string;
  canEdit: boolean;
  /** Whether this person may delete the task (whoever reported it, the lead or an admin). */
  canDelete: (t: Task) => boolean;
  run: Run;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
}) {
  const backlog = mode === "backlog";
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [skill, setSkill] = useState("");
  const [language, setLanguage] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);

  const list = useMemo(
    () => p.tasks.filter((t) => isActive(t) && t.inBacklog === backlog).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [p.tasks, backlog],
  );
  const skills = [...new Set(list.flatMap((t) => t.skills))].sort();
  const languages = [...new Set(list.flatMap((t) => t.languages))].sort();
  const count = (f: Filter) =>
    f === "all" ? list.length : f === "mine" ? list.filter((t) => t.owner?.id === meId).length : list.filter((t) => t.status === f).length;

  const needle = q.trim().toLowerCase();
  const shown = list.filter(
    (t) =>
      (filter === "all" || (filter === "mine" ? t.owner?.id === meId : t.status === filter)) &&
      (!needle || t.title.toLowerCase().includes(needle) || t.comment.toLowerCase().includes(needle)) &&
      (!skill || t.skills.includes(skill)) &&
      (!language || t.languages.includes(language)) &&
      (!assignee || (assignee === "none" ? !t.owner : t.owner?.id === assignee)) &&
      (!priority || t.priority === priority),
  );
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE, current * PAGE);
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const pickedRows = list.filter((t) => picked.has(t.id));
  const allOnPage = rows.length > 0 && rows.every((t) => picked.has(t.id));
  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const bulk = (action: Parameters<typeof api.bulkTasks>[2]) =>
    run(() => api.bulkTasks(p.slug, [...picked], action)).then(() => {
      setPicked(new Set());
      setConfirmDelete(false);
    });
  const update = (t: Task, change: Parameters<typeof api.updateTask>[2]) => void run(() => api.updateTask(p.slug, t.id, change));

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="text-lg font-bold">{backlog ? "Task backlog" : "Tasks"}</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {(backlog ? (["all", "mine"] as Filter[]) : (["all", "mine", "todo", "in_progress", "done"] as Filter[])).map((f) => (
            <FilterPill key={f} on={filter === f} onClick={() => reset(setFilter)(f)}>
              {f === "all" ? "All" : f === "mine" ? "Mine" : STATUS_LABEL[f]} · {count(f)}
            </FilterPill>
          ))}
          {canEdit && <button onClick={onAdd} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add task</button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        <SearchBox value={q} onChange={reset(setQ)} placeholder={backlog ? "Search the backlog" : "Search tasks"} />
        <select value={skill} onChange={(e) => reset(setSkill)(e.target.value)} aria-label="Skill" className={selectCls}>
          <option value="">All skills</option>
          {skills.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={language} onChange={(e) => reset(setLanguage)(e.target.value)} aria-label="Language" className={selectCls}>
          <option value="">All languages</option>
          {languages.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={assignee} onChange={(e) => reset(setAssignee)(e.target.value)} aria-label="Doing it" className={selectCls}>
          <option value="">Everyone</option>
          <option value="none">Unassigned</option>
          {p.team.map((m) => <option key={m.memberId} value={m.memberId}>{m.memberId === meId ? `${m.name} (me)` : m.name}</option>)}
        </select>
        <select value={priority} onChange={(e) => reset(setPriority)(e.target.value)} aria-label="Priority" className={selectCls}>
          <option value="">All priorities</option>
          {PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}
        </select>
      </div>

      {canEdit && picked.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-y border-line bg-ink px-4 py-2 text-sm text-white">
          <span className="font-semibold">{picked.size} selected</span>
          <span className="flex-1" />
          {backlog ? (
            <button onClick={() => void bulk("tasks")} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Move to tasks</button>
          ) : (
            <>
              <button onClick={() => void bulk("in_progress")} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Start</button>
              <button onClick={() => void bulk("done")} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Mark done</button>
              <button onClick={() => void bulk("backlog")} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Move to backlog</button>
            </>
          )}
          <button onClick={() => void bulk("archive")} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Archive</button>
          {pickedRows.every(canDelete) &&
            (confirmDelete ? (
              <span className="flex items-center gap-1 rounded-md bg-alert px-2 py-1 text-xs text-alert-ink">
                Delete {picked.size} for good?
                <button onClick={() => void bulk("delete")} className="rounded bg-alert-ink px-2 py-0.5 font-semibold text-white">Delete</button>
                <button onClick={() => setConfirmDelete(false)} className="px-1 font-semibold">Keep</button>
              </span>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="rounded-md px-2.5 py-1 font-semibold text-alert ring-1 ring-alert/50 hover:bg-white/10">Delete</button>
            ))}
          <button onClick={() => setPicked(new Set())} className="px-1.5 text-white/70 hover:text-white" aria-label="Clear selection">✕</button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {canEdit && (
                <th className="th w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allOnPage}
                    onChange={() =>
                      setPicked((s) => {
                        const n = new Set(s);
                        for (const t of rows) {
                          if (allOnPage) n.delete(t.id);
                          else n.add(t.id);
                        }
                        return n;
                      })
                    }
                  />
                </th>
              )}
              <th className="th">Task</th>
              <th className="th">Reported by</th>
              <th className="th">Doing it</th>
              <th className="th">Priority</th>
              <th className="th">Status</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const main = backlog ? { label: "Move to tasks", change: { inBacklog: false } } : mainAction(t, meId);
              return (
                <tr key={t.id} className={`hover:bg-paper/60 ${picked.has(t.id) ? "bg-lime-soft/30" : ""}`}>
                  {canEdit && (
                    <td className="td w-8">
                      <input type="checkbox" checked={picked.has(t.id)} onChange={() => toggle(t.id)} aria-label={`Select ${t.title}`} />
                    </td>
                  )}
                  <td className="td min-w-52">
                    <button onClick={() => onOpen(t.id)} className="text-left font-medium underline-offset-2 hover:underline">{t.title}</button>
                    <Tags items={[...t.skills, ...t.languages]} />
                  </td>
                  <td className="td whitespace-nowrap">{t.reporter?.name ?? "–"}</td>
                  <td className={`td whitespace-nowrap ${t.owner ? "" : "text-muted italic"}`}>{t.owner?.name ?? "Unassigned"}</td>
                  <td className="td"><PriorityBadge priority={t.priority} /></td>
                  <td className="td"><StatusPill status={t.status} /></td>
                  <td className="td text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {canEdit && <button onClick={() => update(t, main.change)} className="btn-dark px-2.5 py-1 text-xs">{main.label}</button>}
                      <RowMenu
                        items={[
                          { label: "View details", onClick: () => onOpen(t.id) },
                          canEdit && { label: "Edit", onClick: () => onEdit(t.id) },
                          canEdit && (backlog ? { label: "Move to tasks", onClick: () => update(t, { inBacklog: false }) } : { label: "Move to backlog", onClick: () => update(t, { inBacklog: true }) }),
                          canEdit && { label: "Archive", onClick: () => update(t, { archived: true }) },
                          canDelete(t) && { label: "Delete", danger: true, onClick: () => void run(() => api.deleteTask(p.slug, t.id)) },
                        ]}
                      />
                    </span>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 7 : 6} className="td py-8 text-center text-muted">
                  {list.length === 0
                    ? backlog
                      ? "The backlog is empty. Move tasks here that can wait."
                      : `No tasks yet.${canEdit ? " Add the first one." : ""}`
                    : "No tasks match these filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={current} pages={pages} onPage={setPage} total={shown.length} size={PAGE} noun="newest first" />
      {!backlog && <p className="border-t border-line px-4 py-2.5 text-xs text-muted">Open → In progress → Done. Archive a task when the team is finished with it.</p>}
    </section>
  );
}

// ---------- Archive → Tasks ----------

const ARCHIVE_PAGE = 15;
/** Hours a finished task took: what was logged on it, else the estimate. */
const taskHours = (t: Task) => t.loggedHours || t.estimateHours || 0;
const finishedOn = (t: Task) => t.doneAt ?? t.archivedAt ?? t.createdAt;

export function ArchiveTasks({ p, onOpen }: { p: ProjectDetail; onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [person, setPerson] = useState("");
  const [period, setPeriod] = useState<Period>("");
  const [page, setPage] = useState(1);
  const all = p.tasks.filter((t) => !!t.archivedAt).sort((a, b) => finishedOn(b).localeCompare(finishedOn(a)));
  const people = [...new Map(all.flatMap((t) => (t.doneBy ? [[t.doneBy.id, t.doneBy.name] as const] : []))).entries()];
  const from = periodStart(period);
  const needle = q.trim().toLowerCase();
  const shown = all.filter(
    (t) => (!needle || t.title.toLowerCase().includes(needle)) && (!person || t.doneBy?.id === person) && (!from || finishedOn(t).slice(0, 10) >= from),
  );
  const pages = Math.max(1, Math.ceil(shown.length / ARCHIVE_PAGE));
  const current = Math.min(page, pages);
  const total = shown.reduce((a, t) => a + taskHours(t), 0);
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-3">
        <h2 className="text-lg font-bold">Archived tasks</h2>
        <span className="font-mono text-xs text-muted">{shown.length} DONE · {hrs(total)}H TOTAL</span>
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search archived tasks" />
        <select value={person} onChange={(e) => { setPerson(e.target.value); setPage(1); }} aria-label="Done by" className={selectCls}>
          <option value="">Everyone</option>
          {people.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select value={period} onChange={(e) => { setPeriod(e.target.value as Period); setPage(1); }} aria-label="Period" className={selectCls}>
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Task</th>
              <th className="th">Reported by</th>
              <th className="th">Done by</th>
              <th className="th">Hours</th>
              <th className="th">Done on</th>
            </tr>
          </thead>
          <tbody>
            {shown.slice((current - 1) * ARCHIVE_PAGE, current * ARCHIVE_PAGE).map((t) => (
              <tr key={t.id} className="cursor-pointer hover:bg-paper/60" onClick={() => onOpen(t.id)}>
                <td className="td font-medium">
                  <button className="text-left hover:underline">{t.title}</button>
                  {t.status !== "done" && <span className="ml-2"><StatusPill status={t.status} /></span>}
                </td>
                <td className="td whitespace-nowrap">{t.reporter?.name ?? "–"}</td>
                <td className="td whitespace-nowrap">{t.doneBy?.name ?? "–"}</td>
                <td className="td font-mono text-xs">{taskHours(t) ? `${hrs(taskHours(t))}h` : "–"}</td>
                <td className="td whitespace-nowrap">{dayDate(finishedOn(t))}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="td py-8 text-center text-muted">{all.length === 0 ? "Nothing archived yet." : "No archived tasks match these filters."}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={current} pages={pages} onPage={setPage} total={shown.length} size={ARCHIVE_PAGE} noun="newest first" />
    </section>
  );
}

/** Tasks finished since Monday, for the Overview. */
export const doneThisWeek = (p: ProjectDetail) =>
  p.tasks.filter((t) => t.status === "done" && t.doneAt && t.doneAt >= weekStartIso()).sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));

// ---------- task side panel ----------

/** Clicking a task: a panel from the right with its details, skills and languages, hours, comments and history. */
export function TaskPanel({
  p,
  taskId,
  meId,
  canEdit,
  run,
  onEdit,
  onClose,
}: {
  p: ProjectDetail;
  taskId: string | null;
  meId: string;
  canEdit: boolean;
  run: Run;
  onEdit: (id: string) => void;
  onClose: () => void;
}) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (taskId && !d.open) d.showModal();
    if (!taskId && d.open) d.close();
  }, [taskId]);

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
    // Reload after every change to the project (p), so the details and history stay current.
  }, [p, taskId]);

  const close = () => {
    setTask(null);
    setError("");
    setComment("");
    onClose();
  };
  const t = task && task.id === taskId ? task : null;
  const row = p.tasks.find((x) => x.id === taskId);
  const update = (change: Parameters<typeof api.updateTask>[2]) => t && void run(() => api.updateTask(p.slug, t.id, change));
  const discord = p.discordInvite || null;

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!t || !comment.trim()) return;
    setBusy(true);
    try {
      await api.commentOnTask(p.slug, t.id, comment.trim());
      setComment("");
      setTask(await api.task(p.slug, t.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => e.target === ref.current && close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl bg-white p-0 shadow-2xl backdrop:bg-ink/40"
    >
      {taskId && (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{row?.archivedAt ? "Archived task" : row?.inBacklog ? "Backlog" : "Task"}</p>
              <h2 className="mt-0.5 text-lg leading-snug font-bold">{t?.title ?? row?.title ?? "Task"}</h2>
              {t && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusPill status={t.status} />
                  <PriorityBadge priority={t.priority} />
                </div>
              )}
            </div>
            <button onClick={close} aria-label="Close" className="text-muted hover:text-ink">✕</button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
            {error && <ErrorBox error={error} />}
            {!t && !error && <Loading />}
            {t && (
              <>
                <section>
                  <p className="label">Description</p>
                  {t.comment ? (
                    <div className="rounded-xl bg-paper p-3 leading-relaxed"><LinkText text={t.comment} /></div>
                  ) : (
                    <p className="text-muted">No description yet.</p>
                  )}
                </section>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl ring-1 ring-line p-3">
                  <Fact label="Doing it">{t.owner?.name ?? <span className="text-muted italic">Unassigned</span>}</Fact>
                  <Fact label="Reported by">{t.reporter?.name ?? "–"}</Fact>
                  <Fact label="Due">{t.dueDate ? dayDate(t.dueDate) : "–"}</Fact>
                  <Fact label="Hours logged">{hrs(t.loggedHours)}h{t.estimateHours ? ` of ~${hrs(t.estimateHours)}h` : ""}</Fact>
                  <Fact label="Created">{dayDate(t.createdAt)}</Fact>
                  <Fact label={t.status === "missed" ? "Dropped" : "Done"}>{t.doneAt ? `${dayDate(t.doneAt)}${t.doneBy ? ` · ${t.doneBy.name}` : ""}` : "–"}</Fact>
                </dl>

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TagEditor label="Skills" value={t.skills} options={ALL_SKILLS} disabled={!canEdit} onChange={(skills) => update({ skills })} />
                  <TagEditor label="Languages" value={t.languages} options={LANGUAGES} disabled={!canEdit} onChange={(languages) => update({ languages })} />
                </section>

                <section>
                  <p className="label">Hours on this task</p>
                  {t.hours.length === 0 ? (
                    <p className="text-muted">No hours logged on it yet.</p>
                  ) : (
                    <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
                      {t.hours.map((h) => (
                        <li key={h.id} className="flex items-center gap-3 px-3 py-2">
                          <span className="w-20 shrink-0 text-xs text-muted">{dayDate(h.date)}</span>
                          <span className="min-w-0 flex-1 truncate">{h.memberName} · {h.note}</span>
                          <span className="font-mono text-xs">{hrs(h.hours)}h</span>
                          {h.status !== "approved" && <span className="text-[10px] font-semibold text-muted uppercase">{h.status}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section>
                  <p className="label">Comments</p>
                  {t.comments.length === 0 && <p className="text-muted">No comments yet.</p>}
                  <ul className="space-y-2">
                    {t.comments.map((c) => (
                      <li key={c.id} className="rounded-xl bg-paper p-3">
                        <p className="text-xs text-muted"><strong className="text-ink">{c.author?.name ?? "Someone"}</strong> · {dayDate(c.createdAt)}</p>
                        <p className="mt-1"><LinkText text={c.body} /></p>
                      </li>
                    ))}
                  </ul>
                  {canEdit && (
                    <form onSubmit={send} className="mt-2 flex gap-2">
                      <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={3000} placeholder="Write a comment…" aria-label="Write a comment" className="input py-1.5 text-sm" />
                      <button disabled={busy || !comment.trim()} className="btn-dark px-3 py-1.5 text-sm">Send</button>
                    </form>
                  )}
                  <p className="mt-2 text-xs text-muted">
                    Longer discussion?{" "}
                    {discord ? (
                      <a href={discord} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">Discuss in Discord {p.chatChannel} ↗</a>
                    ) : (
                      <>Discuss it in Discord in <strong className="text-ink">{p.chatChannel}</strong>.</>
                    )}
                  </p>
                </section>

                {t.events.length > 0 && (
                  <section>
                    <p className="label">History</p>
                    <ul className="space-y-1 text-xs text-muted">
                      {t.events.map((e) => (
                        <li key={e.id}>{dayDate(e.createdAt)} · {e.actor?.name ?? "Someone"} {e.text}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>

          {t && canEdit && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
              {t.archivedAt ? (
                <button onClick={() => update({ archived: false })} className="btn-line py-1.5 text-sm">Restore to tasks</button>
              ) : (
                <>
                  {t.status === "todo" && <button onClick={() => update({ status: "in_progress", ...(t.owner ? {} : { ownerId: meId }) })} className="btn-dark py-1.5 text-sm">Start</button>}
                  {t.status === "in_progress" && <button onClick={() => update({ status: "done" })} className="btn-dark py-1.5 text-sm">Mark done</button>}
                  {t.status === "done" && <button onClick={() => update({ status: "todo" })} className="btn-line py-1.5 text-sm">Reopen</button>}
                  <button onClick={() => update({ archived: true })} className="btn-line py-1.5 text-sm">Archive</button>
                </>
              )}
              <span className="flex-1" />
              <button onClick={() => onEdit(t.id)} className="btn-line py-1.5 text-sm">Edit</button>
            </div>
          )}
        </div>
      )}
    </dialog>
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

/** Chips with ✕ and an input that suggests from a list but takes anything typed. */
export function TagEditor({ label, value, options, onChange, disabled }: { label: string; value: string[]; options: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const [draft, setDraft] = useState("");
  const id = `tags-${label}`;
  const add = () => {
    const v = draft.trim();
    if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase()) && value.length < 12) onChange([...value, v]);
    setDraft("");
  };
  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex flex-wrap gap-1">
        {value.length === 0 && <span className="text-xs text-muted">None</span>}
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded bg-paper px-1.5 py-0.5 text-xs font-medium">
            {v}
            {!disabled && (
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="text-muted hover:text-ink">×</button>
            )}
          </span>
        ))}
      </div>
      {!disabled && (
        <div className="mt-1.5 flex gap-1.5">
          <input
            list={id}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            maxLength={60}
            placeholder={`Add ${label.toLowerCase().replace(/s$/, "")}…`}
            aria-label={`Add ${label.toLowerCase()}`}
            className="input py-1 text-xs"
          />
          <datalist id={id}>{options.map((o) => <option key={o} value={o} />)}</datalist>
          <button type="button" onClick={add} disabled={!draft.trim()} className="rounded-md px-2 text-xs font-semibold ring-1 ring-line hover:bg-paper disabled:opacity-40">Add</button>
        </div>
      )}
    </div>
  );
}

// ---------- new / edit task form ----------

/** "+ Add task" (no task) or Edit. Opens as a pop-up. */
export function TaskForm({
  p,
  meId,
  task,
  backlog,
  onSave,
  onCancel,
}: {
  p: ProjectDetail;
  meId: string;
  task?: Task;
  /** New tasks start on the backlog. */
  backlog?: boolean;
  onSave: (data: TaskInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [skills, setSkills] = useState<string[]>(task?.skills ?? []);
  const [languages, setLanguages] = useState<string[]>(task?.languages ?? []);
  const people = p.team.map((m) => ({ id: m.memberId, name: m.memberId === meId ? `${m.name} (me)` : m.name }));
  // An admin who isn't on the team can still report a task as themselves.
  if (!people.some((x) => x.id === meId)) people.unshift({ id: meId, name: "Me" });
  const reporter = task?.reporter;
  if (reporter && !people.some((x) => x.id === reporter.id)) people.push({ id: reporter.id, name: reporter.name });
  const statuses: TaskStatus[] = task && task.status === "missed" ? ["todo", "in_progress", "done", "missed"] : ["todo", "in_progress", "done"];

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
        priority: String(f.get("priority")) as TaskPriority,
        dueDate: String(f.get("due")) || null,
        inBacklog: task ? task.inBacklog : f.get("backlog") === "on",
        skills,
        languages,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <Field label="Task title">
        <input name="title" defaultValue={task?.title} required maxLength={200} placeholder="What needs doing?" className="input" />
      </Field>
      <Field label="Description" hint="Links you paste show up as clickable.">
        <textarea name="comment" defaultValue={task?.comment} rows={4} maxLength={5000} placeholder="Details, notes or links, e.g. https://…" className="input" />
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
        <Field label="Priority">
          <select name="priority" defaultValue={task?.priority ?? "medium"} className="input">
            {PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={task?.status ?? "todo"} className="input">
            {statuses.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </Field>
        <Field label="Due date (optional)">
          <input name="due" type="date" min={task ? undefined : today()} defaultValue={task?.dueDate?.slice(0, 10) ?? ""} className="input" />
        </Field>
        <Field label="Approx. hours (optional)">
          <input name="estimate" type="number" min={0.5} max={500} step={0.5} defaultValue={task?.estimateHours ?? ""} placeholder="~h" className="input" />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TagEditor label="Skills" value={skills} options={ALL_SKILLS} onChange={setSkills} />
        <TagEditor label="Languages" value={languages} options={LANGUAGES} onChange={setLanguages} />
      </div>
      {!task && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="backlog" defaultChecked={backlog} /> Put it on the backlog (it can wait)
        </label>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
        <button disabled={busy} className="btn-dark">{busy ? "Saving…" : task ? "Save task" : "Add task"}</button>
      </div>
    </form>
  );
}

/** "+ Add task" and Edit share one pop-up. */
export function TaskFormModal({
  p,
  meId,
  editing,
  adding,
  backlog,
  run,
  onClose,
}: {
  p: ProjectDetail;
  meId: string;
  editing: string | null;
  adding: boolean;
  backlog: boolean;
  run: Run;
  onClose: () => void;
}) {
  const task = editing ? p.tasks.find((t) => t.id === editing) : undefined;
  const open = adding || !!task;
  return (
    <Modal open={open} onClose={onClose} title={task ? "Edit task" : "Add task"}>
      {open && (
        <TaskForm
          key={task?.id ?? "new"}
          p={p}
          meId={meId}
          task={task}
          backlog={backlog}
          onCancel={onClose}
          onSave={(data) => run(() => (task ? api.updateTask(p.slug, task.id, data) : api.addTask(p.slug, data))).then(onClose)}
        />
      )}
    </Modal>
  );
}
