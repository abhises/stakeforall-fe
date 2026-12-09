"use client";

import { ChannelAccess } from "./ChannelAccess";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { hrs, isoWeek, longDate, pct } from "@/lib/format";
import { useQueryParam, useResource } from "@/lib/hooks";
import type { ProjectDetail, Stage } from "@/lib/types";
import { AddHoursForm, ArchiveHours, HoursTab } from "./hours";
import { ArchiveTasks, doneThisWeek, isActive, TaskFormModal, TaskList, TaskPanel, type Task } from "./tasks";
import { LogTab } from "./log";
import { DocumentsTab, ExperimentsTab, FeedbackTab, RoadmapTab } from "./workspaceTabs";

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

/** Where each tab lives in the tab bar: Overview ▾ · Tasks ▾ · Hours · Archive ▾ · Experiments · Roadmap · Documents · Feedback · Log. */
const TAB_IDS = ["overview", "tasks", "backlog", "hours", "archive-tasks", "archive-hours", "experiments", "roadmap", "documents", "feedback", "log"] as const;
type Tab = (typeof TAB_IDS)[number];
const TAB_BAR: { label: string; tab?: Tab; menu?: { tab: Tab; label: string }[] }[] = [
  { label: "Overview", tab: "overview" },
  { label: "Tasks", menu: [{ tab: "tasks", label: "Tasks" }, { tab: "backlog", label: "Task backlog" }] },
  { label: "Hours", tab: "hours" },
  { label: "Archive", menu: [{ tab: "archive-tasks", label: "Tasks" }, { tab: "archive-hours", label: "Hours" }] },
  { label: "Experiments", tab: "experiments" },
  { label: "Roadmap", tab: "roadmap" },
  { label: "Documents", tab: "documents" },
  { label: "Feedback", tab: "feedback" },
  { label: "Log", tab: "log" },
];
const WORKSPACE_TABS = { experiments: ExperimentsTab, roadmap: RoadmapTab, documents: DocumentsTab, feedback: FeedbackTab } as const;

export function ProjectView({ slug }: { slug: string }) {
  const me = useSession();
  const { refresh: refreshSession } = useAuth();
  const fetcher = useCallback(() => api.project(slug), [slug]);
  const { data: p, setData, error, reload } = useResource(fetcher);
  const [logOpen, setLogOpen] = useState(false);
  const [logTask, setLogTask] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [openTask, setOpenTask] = useQueryParam("task", "");
  const [tabParam, setTabParam] = useQueryParam("tab", "overview");
  const tab: Tab = (TAB_IDS as readonly string[]).includes(tabParam) ? (tabParam as Tab) : tabParam === "archive" ? "archive-tasks" : "overview";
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

  const isAdmin = me.role === "admin";
  const canEdit = p.viewer.onTeam || isAdmin;
  const canLog = p.viewer.onTeam && p.stage !== "stopped";
  const canDelete = (t: Task) => canEdit && (t.reporter?.id === me.id || p.viewer.isLead || isAdmin);
  const canJoin = !p.viewer.onTeam && (p.stage === "sprint" || p.stage === "continuing") && me.role !== "observer";
  const toReview = p.pendingLogs.filter((l) => l.memberId !== me.id);
  const logHours = (taskId = "") => {
    setLogTask(taskId);
    setLogOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl text-[15px]">
      <p className="font-mono text-xs text-muted">
        stakeforall.com / <Link href="/projects" className="hover:text-ink">Startups</Link> / <span className="text-ink">{p.name}</span>
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-3xl">{p.name}</h1>
          {p.viewer.onTeam && (
            <p className="font-mono text-[10px] uppercase tracking-wider text-lime-deep">{p.viewer.isLead ? "You lead this team" : "You're on this team"}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ChannelAccess slug={slug} channel={p.chatChannel} requested={p.viewer.channelRequested} isLead={p.viewer.isLead} invite={p.discordInvite} />
          <a href={`/s/${slug}`} target="_blank" rel="noopener" className="btn-line py-2 text-sm">Public page</a>
          {canLog && <button onClick={() => logHours()} className="btn-dark py-2 text-sm">+ Add hours</button>}
          {canJoin && <JoinButton onJoin={(h) => run(() => api.joinProject(slug, h), true)} />}
        </div>
      </div>

      <TabBar value={tab} onChange={setTab} counts={{ hours: toReview.length }} />

      {actionError && (
        <div className="mt-4">
          <ErrorBox error={actionError} />
        </div>
      )}

      {p.stage === "vote" && (
        <VoteBanner p={p} canVote={me.role !== "observer"} onVote={(c) => run(() => api.voteContinuation(slug, c))} />
      )}

      <div className="mt-5">
        {tab === "overview" && (
          <Overview
            p={p}
            meId={me.id}
            toReview={toReview.length}
            onTab={setTab}
            onOpen={setOpenTask}
            onLeave={() => run(() => api.leaveProject(slug), true)}
            onStage={(stage, title) => run(() => api.setStage(slug, stage, title), true)}
          />
        )}
        {(tab === "tasks" || tab === "backlog") && (
          <TaskList
            key={tab}
            p={p}
            mode={tab}
            meId={me.id}
            canEdit={canEdit}
            canDelete={canDelete}
            run={run}
            onOpen={setOpenTask}
            onEdit={setEditing}
            onAdd={() => setAdding(true)}
          />
        )}
        {tab === "hours" && <HoursTab p={p} meId={me.id} isAdmin={isAdmin} canLog={canLog} run={run} onLog={() => logHours()} />}
        {tab === "archive-tasks" && <ArchiveTasks p={p} onOpen={setOpenTask} />}
        {tab === "archive-hours" && <ArchiveHours p={p} />}
        {tab === "log" && <LogTab p={p} />}
        {tab in WORKSPACE_TABS && <WorkspaceTab key={tab} p={p} meId={me.id} canEdit={canEdit} view={WORKSPACE_TABS[tab as keyof typeof WORKSPACE_TABS]} />}
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Add hours">
        {logOpen && (
          <AddHoursForm
            p={p}
            taskId={logTask}
            onCancel={() => setLogOpen(false)}
            onDone={() => {
              setLogOpen(false);
              void reload();
            }}
          />
        )}
      </Modal>
      <TaskFormModal
        p={p}
        meId={me.id}
        editing={editing}
        adding={adding}
        backlog={tab === "backlog"}
        run={run}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
      />
      <TaskPanel
        p={p}
        taskId={openTask || null}
        meId={me.id}
        canEdit={canEdit}
        run={run}
        onEdit={(id) => {
          setOpenTask("");
          setEditing(id);
        }}
        onClose={() => setOpenTask("")}
      />
    </div>
  );
}

/** The tab bar; Tasks and Archive open a small menu. */
function TabBar({ value, onChange, counts }: { value: Tab; onChange: (t: Tab) => void; counts: Partial<Record<Tab, number>> }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <nav ref={ref} className="mt-4 flex flex-wrap gap-x-1 border-b border-line" aria-label="Project sections">
      {TAB_BAR.map((item) => {
        const active = item.tab === value || !!item.menu?.some((m) => m.tab === value);
        const count = item.tab ? counts[item.tab] : undefined;
        const cls = `-mb-px flex items-center gap-1 border-b-2 px-2.5 py-2 text-sm font-medium transition-colors ${
          active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
        }`;
        if (!item.menu) {
          return (
            <button key={item.label} onClick={() => onChange(item.tab!)} aria-current={active ? "page" : undefined} className={cls}>
              {item.label}
              {count ? <span className="rounded-full bg-lime px-1.5 font-mono text-[10px] leading-4 text-ink">{count}</span> : null}
            </button>
          );
        }
        return (
          <div key={item.label} className="relative">
            <button onClick={() => setOpen(open === item.label ? null : item.label)} aria-expanded={open === item.label} aria-haspopup="menu" className={cls}>
              {item.label}
              {active && item.menu.find((m) => m.tab === value)?.label !== item.label && (
                <span className="text-xs text-muted">: {item.menu.find((m) => m.tab === value)?.label}</span>
              )}
              <span aria-hidden className="text-[10px]">▾</span>
            </button>
            {open === item.label && (
              <div role="menu" className="absolute left-0 z-30 mt-1 w-44 overflow-hidden rounded-xl bg-white py-1 text-sm shadow-lg ring-1 ring-line">
                {item.menu.map((m) => (
                  <button
                    key={m.tab}
                    role="menuitem"
                    onClick={() => {
                      setOpen(null);
                      onChange(m.tab);
                    }}
                    className={`block w-full px-3 py-1.5 text-left hover:bg-paper ${m.tab === value ? "font-semibold" : ""}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Overview({
  p,
  meId,
  toReview,
  onTab,
  onOpen,
  onLeave,
  onStage,
}: {
  p: ProjectDetail;
  meId: string;
  toReview: number;
  onTab: (t: Tab) => void;
  onOpen: (id: string) => void;
  onLeave: () => void;
  onStage: (stage: Stage, milestoneTitle?: string) => void;
}) {
  const done = doneThisWeek(p);
  const open = p.tasks.filter((t) => isActive(t) && !t.inBacklog && t.status !== "done").length;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        {(p.description || p.tagline) && <p className="leading-relaxed text-ink/80">{p.description || p.tagline}</p>}
        {toReview > 0 && (
          <button onClick={() => onTab("hours")} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-lime-soft/70 px-4 py-3 text-left text-sm">
            <span>
              <strong>{toReview} hours {toReview === 1 ? "entry waits" : "entries wait"} for a teammate.</strong> Anyone but the person who logged them can approve.
            </span>
            <span className="font-semibold whitespace-nowrap">Review →</span>
          </button>
        )}
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-3">
            <h2 className="text-lg font-bold">Done this week</h2>
            <span className="font-mono text-xs text-muted">WEEK {isoWeek()} · {done.length} DONE · {open} OPEN</span>
          </div>
          {done.length > 0 ? (
            <ul className="divide-y divide-line border-t border-line">
              {done.map((t) => (
                <li key={t.id}>
                  <button onClick={() => onOpen(t.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-paper/60">
                    <span className="flex size-5 items-center justify-center rounded-full bg-lime-soft text-[11px] text-lime-deep" aria-hidden>✓</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                    <span className="text-muted">{t.doneBy?.name}</span>
                    <span className="w-10 text-right font-mono text-xs">{t.loggedHours ? `${hrs(t.loggedHours)}h` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-line px-4 py-6 text-center text-sm text-muted">Nothing finished yet this week.</p>
          )}
          <button onClick={() => onTab("tasks")} className="block w-full border-t border-line px-4 py-2.5 text-left text-sm font-semibold hover:bg-paper/60">
            See all tasks →
          </button>
        </section>
        {p.viewer.isLead && NEXT_STAGES[p.stage].length > 0 && <StageControl p={p} onChange={onStage} />}
      </div>

      <aside className="space-y-4">
        <div className="card p-4">
          <p className="eyebrow">Hours worked</p>
          <p className="mt-1 font-mono text-3xl font-semibold">{hrs(p.hoursWorked)}h</p>
          <p className="mt-1 text-xs text-muted">Approved hours on {p.name} · 1 hour = 1 point</p>
          <p className="mt-3 flex justify-between border-t border-line pt-2 text-xs">
            <span className="text-muted">This week</span>
            <span><strong>{hrs(p.hoursThisWeek.total)}h</strong>{p.hoursThisWeek.pending > 0 ? ` · ${hrs(p.hoursThisWeek.pending)}h waiting for review` : ""}</span>
          </p>
        </div>
        <div className="card p-4">
          <p className="eyebrow">People · {p.team.length}</p>
          <ul className="mt-3 space-y-3">
            {p.team.map((t) => (
              <li key={t.memberId} className="flex items-center gap-3">
                <Avatar initials={t.initials} src={t.avatarUrl} size="sm" dark={t.memberId === meId} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    <Link href={`/members/${t.memberId}`} className="hover:underline">{t.name}</Link>
                    {t.isLead && <span className="ml-1.5 chip py-0 text-[10px]">Lead</span>}
                  </p>
                  <p className="truncate text-xs text-muted">{t.skill || "Member"}</p>
                </div>
              </li>
            ))}
          </ul>
          {p.viewer.onTeam && (
            <button onClick={onLeave} className="mt-4 w-full rounded-lg py-2 text-xs font-medium text-muted ring-1 ring-line hover:text-ink">
              Leave startup (you keep your points)
            </button>
          )}
        </div>
      </aside>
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

/** Experiments, Roadmap, Documents and Feedback load their own data. */
function WorkspaceTab({ p, meId, canEdit, view: View }: { p: ProjectDetail; meId: string; canEdit: boolean; view: (typeof WORKSPACE_TABS)[keyof typeof WORKSPACE_TABS] }) {
  const fetcher = useCallback(() => api.workspace(p.slug), [p.slug]);
  const { data: w, error, reload } = useResource(fetcher);
  const [actError, setActError] = useState<string | null>(null);
  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!w) return <Loading />;
  const act = async (fn: () => Promise<unknown>) => {
    setActError(null);
    try {
      await fn();
    } catch (e) {
      setActError((e as Error).message);
    }
    await reload();
  };
  return (
    <div className="space-y-3">
      {actError && <ErrorBox error={actError} />}
      <View p={p} w={w} meId={meId} canEdit={canEdit && w.viewer.onTeam} act={act} />
    </div>
  );
}
