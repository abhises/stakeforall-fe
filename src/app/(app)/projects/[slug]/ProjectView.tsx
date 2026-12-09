"use client";

import { ChannelAccess } from "./ChannelAccess";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading, Modal, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { hrs, isoWeek, longDate, pct, weekStartIso } from "@/lib/format";
import { useQueryParam, useResource } from "@/lib/hooks";
import type { ProjectDetail, Stage } from "@/lib/types";
import { AddHoursForm, HoursTab } from "./hours";
import { ArchiveTab, FinishedTable, isArchived, TaskForm, TaskModal, TasksTab } from "./tasks";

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

const TAB_IDS = ["overview", "tasks", "hours", "archive"] as const;
type Tab = (typeof TAB_IDS)[number];

export function ProjectView({ slug }: { slug: string }) {
  const me = useSession();
  const { refresh: refreshSession } = useAuth();
  const fetcher = useCallback(() => api.project(slug), [slug]);
  const { data: p, setData, error, reload } = useResource(fetcher);
  const [logOpen, setLogOpen] = useState(false);
  const [newTask, setNewTask] = useState(false);
  const [openTask, setOpenTask] = useState<string | null>(null);
  const [tabParam, setTabParam] = useQueryParam("tab", "overview");
  const tab: Tab = (TAB_IDS as readonly string[]).includes(tabParam) ? (tabParam as Tab) : "overview";
  const setTab = (t: Tab) => setTabParam(t);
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

  const canEdit = p.viewer.onTeam || me.role === "admin";
  const canLog = p.viewer.onTeam && p.stage !== "stopped";
  const active = p.tasks.filter((t) => !isArchived(t.status));
  const openCount = active.length;
  const weekStart = weekStartIso();
  const doneThisWeek = p.tasks
    .filter((t) => t.status === "done" && t.doneAt && t.doneAt >= weekStart)
    .sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "tasks", label: "Tasks" },
    { id: "hours", label: "Hours", count: p.viewer.isLead ? p.pendingLogs.length : undefined },
    { id: "archive", label: "Archive" },
  ];
  const canJoin = !p.viewer.onTeam && (p.stage === "sprint" || p.stage === "continuing") && me.role !== "observer";

  return (
    <div className="mx-auto max-w-6xl">
      {/* Top bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted">
          stakeforall.com / <Link href="/projects" className="hover:text-ink">Startups</Link> / <span className="text-ink">{p.name}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ChannelAccess slug={slug} channel={p.chatChannel} requested={p.viewer.channelRequested} isLead={p.viewer.isLead} invite={p.discordInvite} />
          <Link href={`/projects/${slug}/workspace`} className="btn-line">Workspace</Link>
          <a href={`/s/${slug}`} target="_blank" rel="noopener" className="btn-line">Public page</a>
          {canLog && (
            <button onClick={() => setLogOpen(true)} className="btn-dark">
              + Add hours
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
            {p.viewer.onTeam && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-lime-deep">
                {p.viewer.isLead ? "You lead this team" : "You're on this team"}
              </span>
            )}
          </div>
          <p className="mt-1 text-muted">{p.tagline}</p>
        </div>
      </section>

      {p.stage === "vote" && (
        <VoteBanner p={p} canVote={me.role !== "observer"} onVote={(c) => run(() => api.voteContinuation(slug, c))} />
      )}

      <div className="mt-6">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>

      <div className="mt-6">
        {tab === "overview" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
              {p.viewer.isLead && p.pendingLogs.length > 0 && (
                <button onClick={() => setTab("hours")} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-lime-soft/70 px-5 py-4 text-left text-sm">
                  <span>
                    <strong>{p.pendingLogs.length} hours {p.pendingLogs.length === 1 ? "entry waits" : "entries wait"} for your approval.</strong> They count as points once you approve them.
                  </span>
                  <span className="font-semibold whitespace-nowrap">Review →</span>
                </button>
              )}
              <section className="card overflow-hidden">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
                  <h2 className="text-xl font-bold">Tasks</h2>
                  <span className="font-mono text-xs text-muted">WEEK {isoWeek()} · {doneThisWeek.length} DONE · {openCount} OPEN</span>
                </div>
                {doneThisWeek.length > 0 ? (
                  <FinishedTable tasks={doneThisWeek} onOpen={setOpenTask} />
                ) : (
                  <p className="border-t border-line px-5 py-6 text-center text-sm text-muted">Nothing finished yet this week.</p>
                )}
                <button onClick={() => setTab("tasks")} className="block w-full border-t border-line px-5 py-3 text-left text-sm font-semibold hover:bg-paper/60">
                  See all tasks →
                </button>
              </section>
              {p.viewer.isLead && NEXT_STAGES[p.stage].length > 0 && (
                <StageControl p={p} onChange={(stage, title) => run(() => api.setStage(slug, stage, title), true)} />
              )}
            </div>

            <aside className="space-y-4">
              <div className="card p-5">
                <p className="eyebrow">Hours worked</p>
                <p className="mt-1 font-mono text-3xl font-semibold">{hrs(p.hoursWorked)}h</p>
                <p className="mt-1 text-xs text-muted">Approved hours on {p.name} · 1 hour = 1 point</p>
              </div>
              <div className="card p-5">
                <div className="flex items-baseline justify-between">
                  <p className="eyebrow">People · {p.team.length}</p>
                  <p className="font-mono text-[11px] text-muted">{p.teamWeeklyHours} H/WK</p>
                </div>
                <ul className="mt-3 space-y-3">
                  {p.team.map((t) => (
                    <li key={t.memberId} className="flex items-center gap-3">
                      <Avatar initials={t.initials} src={t.avatarUrl} size="sm" dark={t.memberId === me.id} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          <Link href={`/members/${t.memberId}`} className="hover:underline">{t.name}</Link>
                          {t.isLead && <span className="ml-1.5 chip py-0 text-[10px]">Lead</span>}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {t.skill ? `${t.skill} · ` : ""}{pct(t.share, 0)} of the hours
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
        )}
        {tab === "tasks" && <TasksTab p={p} canEdit={canEdit} run={run} onOpen={setOpenTask} onAdd={() => setNewTask(true)} />}
        {tab === "hours" && <HoursTab p={p} meId={me.id} canLog={canLog} run={run} onLog={() => setLogOpen(true)} />}
        {tab === "archive" && <ArchiveTab p={p} onOpen={setOpenTask} />}
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Add hours">
        <AddHoursForm
          p={p}
          onCancel={() => setLogOpen(false)}
          onDone={() => {
            setLogOpen(false);
            void reload();
          }}
        />
      </Modal>
      <Modal open={newTask} onClose={() => setNewTask(false)} title="New task">
        {newTask && (
          <TaskForm
            p={p}
            meId={me.id}
            onCancel={() => setNewTask(false)}
            onSave={(data) => run(() => api.addTask(slug, data)).then(() => setNewTask(false))}
          />
        )}
      </Modal>
      <TaskModal p={p} taskId={openTask} meId={me.id} canEdit={canEdit} run={run} onClose={() => setOpenTask(null)} />
    </div>
  );
}

function JoinButton({ onJoin }: { onJoin: (hours: number) => void }) {
  const [hours, setHours] = useState(5);
  return (
    <span className="flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
      <input
        type="number"
        min={1}
        max={168}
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
