"use client";

import { useState, type FormEvent } from "react";
import { HoursReviewModal } from "@/components/app/HoursReviewModal";
import { ErrorBox, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { dayDate, hrs, today } from "@/lib/format";
import type { ProjectDetail } from "@/lib/types";
import { isArchived, LinkText } from "./tasks";

type Run = (fn: () => Promise<unknown>) => Promise<void>;

/** Hours tab: the team's hours log (the lead approves or rejects here), this week and the approved total. */
export function HoursTab({ p, meId, canLog, run, onLog }: { p: ProjectDetail; meId: string; canLog: boolean; run: Run; onLog: () => void }) {
  const pending = new Set(p.pendingLogs.map((l) => l.id));
  const [reviewing, setReviewing] = useState<ProjectDetail["workLog"][number] | null>(null);
  // The lead reviews everyone's hours but their own; an admin can review any.
  const canReview = (l: ProjectDetail["workLog"][number]) => p.viewer.isLead && l.memberId !== meId;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-3">
          <h2 className="text-xl font-bold">Hours log</h2>
          {canLog && <button onClick={onLog} className="btn-dark px-3 py-1.5 text-sm">+ Add hours</button>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th">Date</th>
                <th className="th">Person</th>
                <th className="th">What</th>
                <th className="th">Hours</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {p.workLog.map((l) => (
                <tr key={l.id}>
                  <td className="td whitespace-nowrap">{dayDate(l.date)}</td>
                  <td className="td whitespace-nowrap">{l.memberName}</td>
                  <td className="td">
                    {l.task && <p className="font-semibold">{l.task.title}</p>}
                    {(!l.task || l.note !== l.task.title) && (
                      <p className={l.task ? "text-xs text-muted" : "font-semibold"}>
                        <LinkText text={l.note} />
                      </p>
                    )}
                    {l.adminNote && <p className="mt-0.5 text-xs text-muted">Note: {l.adminNote}</p>}
                  </td>
                  <td className="td font-mono text-xs">{hrs(l.hours)}h</td>
                  <td className="td whitespace-nowrap">
                    <span className="flex items-center gap-1">
                      {l.status === "approved" ? (
                        <span className="rounded-md bg-lime-soft px-2 py-0.5 text-xs font-semibold text-lime-deep">Approved</span>
                      ) : l.status === "questioned" ? (
                        <span className="rounded-md bg-alert px-2 py-0.5 text-xs font-semibold text-alert-ink">Questioned</span>
                      ) : canReview(l) && pending.has(l.id) ? (
                        <button onClick={() => void run(() => api.decideLog(p.slug, l.id, true))} className="btn-lime px-2.5 py-1 text-xs">Approve</button>
                      ) : (
                        <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">Pending</span>
                      )}
                      {canReview(l) && (
                        <button onClick={() => setReviewing(l)} className="px-1.5 text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
                          Review
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
              {p.workLog.length === 0 && (
                <tr>
                  <td colSpan={5} className="td py-8 text-center text-muted">No hours logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          Hours count as points once the team lead approves them. At most 10 h a day.{p.viewer.isLead ? " Review lets you change, question or reject any entry." : ""}
        </p>
      </section>
      {reviewing && (
        <HoursReviewModal
          entry={{ ...reviewing, projectName: p.name }}
          // Errors stay in the dialog; a success refreshes the page with the new project data.
          submit={(body) => api.reviewLog(p.slug, reviewing.id, body).then((d) => run(() => Promise.resolve(d)))}
          onClose={() => setReviewing(null)}
          onDone={() => setReviewing(null)}
        />
      )}

      <aside className="space-y-4">
        <div className="card p-5">
          <p className="eyebrow">This week</p>
          <p className="mt-1 font-mono text-3xl font-semibold">{hrs(p.hoursThisWeek.total)}h</p>
          <p className="mt-1 text-xs text-muted">
            {p.hoursThisWeek.pending > 0
              ? p.hoursThisWeek.pending === p.hoursThisWeek.total
                ? "Waiting for approval"
                : `${hrs(p.hoursThisWeek.pending)}h waiting for approval`
              : p.hoursThisWeek.total > 0
                ? "All approved"
                : "Nothing logged since Monday"}
          </p>
        </div>
        <div className="card p-5">
          <p className="eyebrow">Approved total</p>
          <p className="mt-1 font-mono text-3xl font-semibold">{hrs(p.hoursWorked)}h</p>
          <p className="mt-1 text-xs text-muted">{hrs(p.totalPoints)} points · 1 hour = 1 point</p>
        </div>
      </aside>
    </div>
  );
}

/** "Add hours": date, hours, an optional task and what you did. */
export function AddHoursForm({ p, onDone, onCancel }: { p: ProjectDetail; onDone: () => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskId, setTaskId] = useState("");
  const open = p.tasks.filter((t) => !isArchived(t.status));
  // The ten most recently archived, for hours logged after finishing.
  const recentDone = p.tasks
    .filter((t) => isArchived(t.status) && t.doneAt)
    .sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""))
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
    <form onSubmit={submit} className="space-y-4">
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
            <optgroup label="Open tasks">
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
        <textarea
          name="note"
          rows={4}
          maxLength={2000}
          required={!taskId}
          placeholder="Describe the work, add links to docs, designs or pull requests…"
          className="input"
        />
      </Field>
      {error && <ErrorBox error={error} />}
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-xs text-muted">
          {p.viewer.isLead ? "As the lead, your hours count right away." : "Hours count as points once the team lead approves them."}
        </p>
        <button type="button" onClick={onCancel} className="btn-line">Cancel</button>
        <button disabled={busy} className="btn-dark">{busy ? "Saving…" : "Submit hours"}</button>
      </div>
    </form>
  );
}
