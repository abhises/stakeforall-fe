"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Field, Loading, Modal, StageBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { eur, longDate, num, pct, pts, shortDate, today } from "@/lib/format";
import { useNow, useResource } from "@/lib/hooks";
import type { ProjectDetail, Stage, TaskStatus } from "@/lib/types";

const NEXT_STAGES: Record<Stage, { stage: Stage; label: string }[]> = {
  sprint: [
    { stage: "continuing", label: "Milestone hit: continue" },
    { stage: "vote", label: "Milestone missed: open a vote" },
  ],
  vote: [
    { stage: "sprint", label: "Members voted to continue: new sprint" },
    { stage: "stopped", label: "Members voted to stop" },
  ],
  continuing: [
    { stage: "company", label: "Spin out as a company" },
    { stage: "stopped", label: "Stop the startup" },
  ],
  company: [{ stage: "stopped", label: "Close the company" }],
  stopped: [],
};

const STATUS_STYLE: Record<TaskStatus, string> = {
  done: "bg-lime-soft text-ink",
  missed: "bg-alert text-alert-ink",
  todo: "bg-paper text-muted",
};

export function ProjectView({ slug }: { slug: string }) {
  const me = useSession();
  const { refresh: refreshSession } = useAuth();
  const now = useNow();
  const fetcher = useCallback(() => api.project(slug), [slug]);
  const { data: p, setData, error, reload } = useResource(fetcher);
  const [logOpen, setLogOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  /** Run a mutation that returns the updated project. */
  const run = (fn: () => Promise<ProjectDetail | unknown>, sessionChanged = false) => {
    setActionError(null);
    return fn()
      .then(async (result) => {
        if (result && typeof result === "object" && "slug" in result) setData(result as ProjectDetail);
        else await reload();
        if (sessionChanged) await refreshSession();
      })
      .catch((e: Error) => setActionError(e.message));
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!p) return <Loading />;

  const ended = now !== null && new Date(p.milestoneDeadline).getTime() < now;
  const canJoin = !p.viewer.onTeam && (p.stage === "sprint" || p.stage === "continuing") && me.role !== "observer";

  return (
    <div className="mx-auto max-w-6xl">
      {/* Top bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted">
          stakeforall.com / <Link href="/projects" className="hover:text-ink">Startups</Link> / <span className="text-ink">{p.name}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white px-3 py-2 text-xs text-muted ring-1 ring-line">
            Team chat happens in Discord <span className="font-mono font-semibold text-ink">{p.chatChannel}</span>
          </span>
          <Link href={`/projects/${slug}/workspace`} className="btn-line">Workspace</Link>
          <a href={`/s/${slug}`} target="_blank" rel="noopener" className="btn-line">Public page</a>
          {p.viewer.onTeam && p.stage !== "stopped" && (
            <button onClick={() => setLogOpen(true)} className="btn-dark">
              + Log hours
            </button>
          )}
          {canJoin && <JoinButton onJoin={(h) => run(() => api.joinProject(slug, h), true)} />}
        </div>
      </div>

      {actionError && (
        <div className="mb-4">
          <ErrorBox error={actionError} />
        </div>
      )}

      {/* Header card */}
      <section className="card flex flex-wrap items-center gap-5 p-6">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-ink text-2xl font-bold text-lime">{p.name[0]}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{p.name}</h1>
            <StageBadge stage={p.stage} />
            {p.broughtIn && <span className="chip">Brought in</span>}
            {p.viewer.onTeam && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-lime-deep">
                {p.viewer.isLead ? "You lead this team" : "You're on this team"}
              </span>
            )}
          </div>
          <p className="mt-1 text-muted">{p.tagline}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-4xl font-semibold">{p.health.score}</p>
          <p className={`text-sm font-medium ${p.health.score < 50 ? "text-alert-ink" : "text-muted"}`}>{p.health.label}</p>
        </div>
      </section>

      {p.stage === "vote" && (
        <VoteBanner p={p} canVote={me.role !== "observer"} onVote={(c) => run(() => api.voteContinuation(slug, c))} />
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Tasks p={p} meId={me.id} ended={ended} run={run} />
          {p.viewer.isLead && p.pendingLogs.length > 0 && (
            <section className="card overflow-hidden">
              <h2 className="px-5 pt-5 pb-3 text-lg font-bold">Hours waiting for your approval</h2>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="th">Date</th>
                    <th className="th">Who</th>
                    <th className="th">What</th>
                    <th className="th text-right">Hours</th>
                    <th className="th text-right">Points</th>
                    <th className="th" />
                  </tr>
                </thead>
                <tbody>
                  {p.pendingLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="td font-mono text-xs">{shortDate(l.date)}</td>
                      <td className="td">{l.memberName}</td>
                      <td className="td">
                        {l.note}
                        <span className="block text-xs text-muted">{l.skill}</span>
                      </td>
                      <td className="td text-right font-mono">{l.hours}</td>
                      <td className="td text-right font-mono">{pts(l.points)}</td>
                      <td className="td text-right whitespace-nowrap">
                        <button onClick={() => run(() => api.decideLog(slug, l.id, true))} className="btn-lime px-3 py-1 text-xs">
                          Approve
                        </button>
                        <button onClick={() => run(() => api.decideLog(slug, l.id, false))} className="ml-1 px-2 text-xs text-muted hover:text-ink">
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </section>
          )}
          {p.viewer.isLead && NEXT_STAGES[p.stage].length > 0 && (
            <StageControl p={p} onChange={(stage, title) => run(() => api.setStage(slug, stage, title), true)} />
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <p className="eyebrow">Hours worked</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{num(p.hoursWorked)}h</p>
            <p className="mt-1 text-xs text-muted">{pts(p.totalPoints)} points earned by the team</p>
          </div>
          <div className="card p-5">
            <p className="eyebrow">Shared budget</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{eur(p.budgetCents / 100)} <span className="text-sm text-muted">left</span></p>
            {p.budgetCents === 0 && (
              <p className="mt-1 text-xs text-muted">Unlocks when {p.name} hits its first milestone.</p>
            )}
            {p.lastMonthProfitCents > 0 && (
              <p className="mt-3 border-t border-line pt-3 text-sm">
                Last month&apos;s profit <span className="font-mono font-semibold">{eur(p.lastMonthProfitCents / 100)}</span>
                <Link href="/wallet" className="mt-1 block text-xs font-semibold underline underline-offset-4">
                  See your payout →
                </Link>
              </p>
            )}
          </div>
          <div className="card p-5">
            <div className="flex items-baseline justify-between">
              <p className="eyebrow">Team · {p.team.length}</p>
              <p className="font-mono text-[11px] text-muted">{p.teamWeeklyHours} H/WK</p>
            </div>
            <ul className="mt-3 space-y-3">
              {p.team.map((t) => (
                <li key={t.memberId} className="flex items-center gap-3">
                  <Avatar initials={t.initials} size="sm" dark={t.memberId === me.id} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {t.name}
                      {t.isLead && <span className="ml-1.5 chip py-0 text-[10px]">Lead</span>}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {t.skill} · {pct(t.share, 0)} of team points
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted">{t.weeklyHours}h</span>
                </li>
              ))}
            </ul>
            {p.viewer.onTeam && (
              <button
                onClick={() => run(() => api.leaveProject(slug), true)}
                className="mt-4 w-full rounded-lg py-2 text-xs font-medium text-muted ring-1 ring-line hover:text-ink"
              >
                Leave startup (you keep your points)
              </button>
            )}
          </div>
        </aside>
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title={`Log hours on ${p.name}`}>
        <LogHoursForm
          slug={slug}
          isLead={p.viewer.isLead}
          skills={me.skills.map((s) => s.skill)}
          onDone={() => {
            setLogOpen(false);
            void reload();
          }}
        />
      </Modal>
    </div>
  );
}

function JoinButton({ onJoin }: { onJoin: (hours: number) => void }) {
  const [hours, setHours] = useState(5);
  return (
    <span className="flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
      <input
        type="number"
        min={5}
        max={40}
        value={hours}
        onChange={(e) => setHours(Number(e.target.value))}
        aria-label="Hours per week"
        className="w-14 rounded-lg px-2 py-1.5 text-sm outline-none"
      />
      <span className="text-xs text-muted">h/wk</span>
      <button onClick={() => onJoin(hours)} className="btn-lime px-3 py-1.5">
        Join team
      </button>
    </span>
  );
}

function VoteBanner({ p, canVote, onVote }: { p: ProjectDetail; canVote: boolean; onVote: (cont: boolean) => void }) {
  const v = p.continuationVote;
  const voted = v.continueWeight + v.stopWeight;
  return (
    <section className="mt-4 rounded-2xl bg-alert p-6">
      <p className="font-semibold text-alert-ink">
        {p.name} missed its milestone. Before the vote closes{p.voteClosesAt ? ` on ${longDate(p.voteClosesAt)}` : ""}, members decide whether it gets another sprint.
      </p>
      <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/60" role="img" aria-label="Weighted vote so far">
        {voted > 0 && <span className="bg-lime-deep" style={{ width: `${(v.continueWeight / v.totalWeight) * 100}%` }} />}
        {voted > 0 && <span className="bg-alert-ink" style={{ width: `${(v.stopWeight / v.totalWeight) * 100}%` }} />}
      </div>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-ink/70">
        Continue {pct(v.continueWeight / v.totalWeight)} · Stop {pct(v.stopWeight / v.totalWeight)} · {v.votes} voted · weighted by lifetime points
      </p>
      {canVote && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={() => onVote(true)} className={v.myVote === true ? "btn-dark" : "btn-line"}>
            Give it another sprint
          </button>
          <button onClick={() => onVote(false)} className={v.myVote === false ? "btn-dark" : "btn-line"}>
            Stop it
          </button>
          {v.myVote !== null && <span className="text-sm text-ink/70">You voted. You can change it until the vote closes.</span>}
        </div>
      )}
    </section>
  );
}

function Tasks({
  p,
  meId,
  ended,
  run,
}: {
  p: ProjectDetail;
  meId: string;
  ended: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("");
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
        <div>
          <p className="eyebrow">
            Sprint {p.sprintNumber} milestone · {ended ? "ended" : "ends"} {shortDate(p.milestoneDeadline)}
          </p>
          <h2 className="mt-1 text-xl font-bold">{p.milestoneTitle}</h2>
          <p className="text-xs text-muted">{p.milestoneLabel}</p>
        </div>
        <span className="font-mono text-xs text-muted">
          {p.tasksDone}/{p.tasks.length} DONE
        </span>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead>
          <tr>
            <th className="th">Task</th>
            <th className="th">Owner</th>
            <th className="th w-32">Status</th>
          </tr>
        </thead>
        <tbody>
          {p.tasks.map((t) => {
            const canEdit = !p.tasksLocked && (p.viewer.isLead || t.owner?.id === meId);
            return (
              <tr key={t.id}>
                <td className="td font-medium">{t.title}</td>
                <td className="td text-muted">{t.owner?.name ?? "Anyone"}</td>
                <td className="td">
                  {canEdit ? (
                    <select
                      value={t.status}
                      onChange={(e) => run(() => api.setTask(p.slug, t.id, e.target.value))}
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize outline-none ${STATUS_STYLE[t.status]}`}
                    >
                      <option value="todo">To do</option>
                      <option value="done">Done</option>
                      <option value="missed">Missed</option>
                    </select>
                  ) : (
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[t.status]}`}>
                      {t.status === "todo" ? "To do" : t.status === "done" ? "Done" : "Missed"}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
          {p.tasks.length === 0 && (
            <tr>
              <td colSpan={3} className="td text-center text-muted">No tasks yet.</td>
            </tr>
          )}
        </tbody>
      </table></div>
      {p.tasksLocked ? (
        <p className="border-t border-line px-5 py-3 font-mono text-[11px] uppercase tracking-wider text-muted">Locked while members vote</p>
      ) : (
        p.viewer.isLead && (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void run(() => api.addTask(p.slug, title, owner || null)).then(() => setTitle(""));
            }}
            className="flex flex-wrap gap-2 border-t border-line px-5 py-3"
          >
            <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="New task" className="input min-w-48 flex-1 py-1.5" />
            <select value={owner} onChange={(e) => setOwner(e.target.value)} className="input w-44 py-1.5" aria-label="Owner">
              <option value="">Anyone</option>
              {p.team.map((m) => (
                <option key={m.memberId} value={m.memberId}>{m.name}</option>
              ))}
            </select>
            <button className="btn-dark py-1.5">Add</button>
          </form>
        )
      )}
    </section>
  );
}

function StageControl({ p, onChange }: { p: ProjectDetail; onChange: (stage: Stage, milestoneTitle?: string) => void }) {
  const [milestone, setMilestone] = useState("");
  return (
    <section className="card p-5">
      <p className="eyebrow">Lead tools</p>
      <h2 className="mt-1 text-lg font-bold">Move {p.name} to the next stage</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {NEXT_STAGES[p.stage].map((n) =>
          n.stage === "sprint" ? (
            <form
              key={n.stage}
              onSubmit={(e) => {
                e.preventDefault();
                onChange("sprint", milestone);
              }}
              className="flex flex-wrap gap-2"
            >
              <input value={milestone} onChange={(e) => setMilestone(e.target.value)} required placeholder="Next sprint's milestone" className="input w-full py-2 sm:w-64" />
              <button className="btn-line">{n.label}</button>
            </form>
          ) : (
            <button key={n.stage} onClick={() => onChange(n.stage)} className="btn-line">
              {n.label}
            </button>
          ),
        )}
      </div>
    </section>
  );
}

function LogHoursForm({ slug, isLead, skills, onDone }: { slug: string; isLead: boolean; skills: string[]; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api.logHours(slug, {
        hours: Number(f.get("hours")),
        date: String(f.get("date")),
        skill: String(f.get("skill")),
        note: String(f.get("note")),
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
        <Field label="Hours">
          <input name="hours" type="number" min={0.25} max={16} step={0.25} defaultValue={2} required className="input" />
        </Field>
        <Field label="Date">
          <input name="date" type="date" defaultValue={today()} max={today()} required className="input" />
        </Field>
      </div>
      <Field label="Skill used" hint="Points use your level in this skill.">
        <select name="skill" className="input">
          {skills.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="What did you do?">
        <input name="note" required maxLength={500} className="input" placeholder="e.g. Customer interviews" />
      </Field>
      <p className="text-xs text-muted">{isLead ? "As the lead, your hours are approved right away." : "Your lead approves the hours before they count."}</p>
      {error && <ErrorBox error={error} />}
      <button disabled={busy || skills.length === 0} className="btn-dark w-full">
        {busy ? "Saving…" : "Log hours"}
      </button>
    </form>
  );
}
