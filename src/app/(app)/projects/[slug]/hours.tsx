"use client";

import { useCallback, useState, type FormEvent } from "react";
import { HoursReviewModal } from "@/components/app/HoursReviewModal";
import { ErrorBox, Field, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { dayDate, hrs, today } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { ProjectDetail } from "@/lib/types";
import { FilterPill, isActive, LinkText, Pager, PERIODS, periodStart, SearchBox, selectCls, type Period, type Run } from "./tasks";

type Entry = ProjectDetail["workLog"][number];
type Filter = "all" | "mine" | "pending";

/**
 * Hours: the team's log. Anyone on the team approves or rejects hours, except whoever logged them.
 * The lead (or an admin) can also review any entry: change the hours, question or reject them.
 */
export function HoursTab({ p, meId, isAdmin, canLog, run, onLog }: { p: ProjectDetail; meId: string; isAdmin: boolean; canLog: boolean; run: Run; onLog: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [reviewing, setReviewing] = useState<Entry | null>(null);
  const canApprove = (l: Entry) => l.pending && l.memberId !== meId && (p.viewer.onTeam || isAdmin);
  const canReview = (l: Entry) => (p.viewer.isLead || isAdmin) && l.memberId !== meId;
  const count = (f: Filter) => (f === "all" ? p.workLog.length : f === "mine" ? p.workLog.filter((l) => l.memberId === meId).length : p.workLog.filter((l) => l.pending).length);
  const shown = p.workLog.filter((l) => filter === "all" || (filter === "mine" ? l.memberId === meId : l.pending));
  const approvable = shown.filter(canApprove);
  const allPicked = approvable.length > 0 && approvable.every((l) => picked.has(l.id));
  const decide = (ids: string[], approve: boolean) => run(() => api.decideLogs(p.slug, ids, approve)).then(() => setPicked(new Set()));
  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="text-lg font-bold">Hours log</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "mine", "pending"] as Filter[]).map((f) => (
            <FilterPill key={f} on={filter === f} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f === "mine" ? "Mine" : "Pending"} · {count(f)}
            </FilterPill>
          ))}
          {canLog && <button onClick={onLog} className="btn-dark ml-1 px-3 py-1.5 text-sm">+ Add hours</button>}
        </div>
      </div>

      {picked.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-y border-line bg-ink px-4 py-2 text-sm text-white">
          <span className="font-semibold">{picked.size} selected</span>
          <span className="flex-1" />
          <button onClick={() => void decide([...picked], true)} className="rounded-md bg-lime px-2.5 py-1 font-semibold text-ink">Approve</button>
          <button onClick={() => void decide([...picked], false)} className="rounded-md px-2.5 py-1 font-semibold ring-1 ring-white/30 hover:bg-white/10">Reject</button>
          <button onClick={() => setPicked(new Set())} className="px-1.5 text-white/70 hover:text-white" aria-label="Clear selection">✕</button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th w-8">
                <input
                  type="checkbox"
                  aria-label="Select all hours you can approve"
                  disabled={approvable.length === 0}
                  checked={allPicked}
                  onChange={() => setPicked(allPicked ? new Set() : new Set(approvable.map((l) => l.id)))}
                />
              </th>
              <th className="th">Date</th>
              <th className="th">Person</th>
              <th className="th">Task</th>
              <th className="th">What</th>
              <th className="th">Hours</th>
              <th className="th">Status</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.id} className={picked.has(l.id) ? "bg-lime-soft/30" : ""}>
                <td className="td w-8">
                  {canApprove(l) && <input type="checkbox" checked={picked.has(l.id)} onChange={() => toggle(l.id)} aria-label={`Select ${l.memberName}'s ${l.hours} h`} />}
                </td>
                <td className="td whitespace-nowrap">{dayDate(l.date)}</td>
                <td className="td whitespace-nowrap">{l.memberName}</td>
                <td className="td font-medium">{l.task ? l.task.title : <span className="text-muted">–</span>}</td>
                <td className="td text-ink/80">
                  {(!l.task || l.note !== l.task.title) && <LinkText text={l.note} />}
                  {l.adminNote && <p className="mt-0.5 text-xs text-muted">Note: {l.adminNote}</p>}
                </td>
                <td className="td font-mono text-xs">{hrs(l.hours)}h</td>
                <td className="td whitespace-nowrap">
                  {l.status === "approved" ? (
                    <span className="rounded-md bg-lime-soft px-2 py-0.5 text-[11px] font-semibold text-lime-deep">Approved</span>
                  ) : l.status === "questioned" ? (
                    <span className="rounded-md bg-alert px-2 py-0.5 text-[11px] font-semibold text-alert-ink">Questioned</span>
                  ) : (
                    <span className="rounded-md bg-paper px-2 py-0.5 text-[11px] font-semibold text-muted ring-1 ring-line">Pending</span>
                  )}
                </td>
                <td className="td text-right whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    {canApprove(l) ? (
                      <>
                        <button onClick={() => void decide([l.id], true)} className="btn-dark px-2.5 py-1 text-xs">Approve</button>
                        <button onClick={() => void decide([l.id], false)} className="rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:bg-paper">Reject</button>
                      </>
                    ) : l.pending && l.memberId === meId ? (
                      <span className="text-xs text-muted">Needs a teammate to approve</span>
                    ) : null}
                    {canReview(l) && (
                      <button onClick={() => setReviewing(l)} className="px-1 text-xs text-muted underline-offset-2 hover:text-ink hover:underline" title="Change, question or reject these hours">
                        Review
                      </button>
                    )}
                  </span>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="td py-8 text-center text-muted">{p.workLog.length === 0 ? "No hours logged yet." : "No hours match this filter."}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
        Hours count as points once a teammate approves them. Anyone can approve, except the person who logged the hours. At most 10 h a day. Approved hours older than the latest 100 entries are in Archive → Hours.
      </p>
      {reviewing && (
        <HoursReviewModal
          entry={{ ...reviewing, projectName: p.name }}
          // Errors stay in the dialog; a success refreshes the page with the new project data.
          submit={(body) => api.reviewLog(p.slug, reviewing.id, body).then((d) => run(() => Promise.resolve(d)))}
          onClose={() => setReviewing(null)}
          onDone={() => setReviewing(null)}
        />
      )}
    </section>
  );
}

const PAGE = 15;

/** Archive → Hours: every approved entry, 15 a page, with search, a person filter and a period filter. */
export function ArchiveHours({ p }: { p: ProjectDetail }) {
  const [q, setQ] = useState("");
  const [person, setPerson] = useState("");
  const [period, setPeriod] = useState<Period>("");
  const [page, setPage] = useState(1);
  const fetcher = useCallback(
    () => api.archivedHours(p.slug, { q: q.trim(), memberId: person, from: periodStart(period) || undefined, limit: PAGE, offset: (page - 1) * PAGE }),
    [p.slug, q, person, period, page],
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
        <h2 className="text-lg font-bold">Approved hours</h2>
        {data && <span className="font-mono text-xs text-muted">{data.total} ENTRIES · {hrs(data.totalHours)}H TOTAL</span>}
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-3">
        <SearchBox value={q} onChange={set(setQ)} placeholder="Search approved hours" />
        <select value={person} onChange={(e) => set(setPerson)(e.target.value)} aria-label="Person" className={selectCls}>
          <option value="">Everyone</option>
          {p.team.map((m) => <option key={m.memberId} value={m.memberId}>{m.name}</option>)}
        </select>
        <select value={period} onChange={(e) => set(setPeriod)(e.target.value as Period)} aria-label="Period" className={selectCls}>
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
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
                  <th className="th">Date</th>
                  <th className="th">Person</th>
                  <th className="th">Task</th>
                  <th className="th">What</th>
                  <th className="th">Hours</th>
                  <th className="th">Approved by</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((l) => (
                  <tr key={l.id}>
                    <td className="td whitespace-nowrap">{dayDate(l.date)}</td>
                    <td className="td whitespace-nowrap">{l.memberName}</td>
                    <td className="td font-medium">{l.task?.title ?? <span className="text-muted">–</span>}</td>
                    <td className="td text-ink/80">{(!l.task || l.note !== l.task.title) && <LinkText text={l.note} />}</td>
                    <td className="td font-mono text-xs">{hrs(l.hours)}h</td>
                    <td className="td whitespace-nowrap text-muted">{l.approvedBy ?? "–"}</td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="td py-8 text-center text-muted">No approved hours match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pager page={Math.min(page, pages)} pages={pages} onPage={setPage} total={data.total} size={PAGE} noun="newest first" />
        </>
      )}
    </section>
  );
}

/** "Add hours": date, hours, an optional task and what you did. */
export function AddHoursForm({ p, taskId: initialTask = "", onDone, onCancel }: { p: ProjectDetail; taskId?: string; onDone: () => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskId, setTaskId] = useState(initialTask);
  const open = p.tasks.filter(isActive);
  // The ten most recently archived, for hours logged after finishing.
  const recentDone = p.tasks
    .filter((t) => !isActive(t))
    .sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? ""))
    .slice(0, 10);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api.logHours(p.slug, {
        hours: Number(f.get("hours")),
        date: String(f.get("date")),
        note: String(f.get("note")).trim(),
        taskId: taskId || null,
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input name="date" type="date" defaultValue={today()} max={today()} required className="input" />
        </Field>
        <Field label="Hours">
          <input name="hours" type="number" min={0.25} max={10} step={0.25} required placeholder="e.g. 2.5" className="input" />
        </Field>
      </div>
      <Field label="Task">
        <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="input">
          <option value="">Link to a task (optional)</option>
          {open.length > 0 && (
            <optgroup label="Tasks">
              {open.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>
          )}
          {recentDone.length > 0 && (
            <optgroup label="Recently archived">
              {recentDone.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>
          )}
        </select>
      </Field>
      <Field label="What did you do?" hint={taskId ? "Optional when you picked the task. Links you paste show up as clickable." : "Links you paste show up as clickable."}>
        <textarea name="note" rows={3} maxLength={2000} required={!taskId} placeholder="Describe the work, add links to docs, designs or pull requests…" className="input" />
      </Field>
      {error && <ErrorBox error={error} />}
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-xs text-muted">Hours count as points once a teammate approves them.</p>
        <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
        <button disabled={busy} className="btn-dark">{busy ? "Saving…" : "Submit hours"}</button>
      </div>
    </form>
  );
}
