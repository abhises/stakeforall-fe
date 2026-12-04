"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { ErrorBox, Field, Loading, Modal, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { MILESTONE_TYPES, STAGES } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { AdminStartup, Stage } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Startups />
    </AdminOnly>
  );
}

const healthTone = (score: number) => (score >= 80 ? "bg-lime" : score >= 65 ? "bg-lime-soft" : "bg-alert text-alert-ink");

function Startups() {
  const { data, error, reload } = useResource(api.adminStartups);
  const [actionError, setActionError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [sprintFor, setSprintFor] = useState<AdminStartup | null>(null);
  const [codeFor, setCodeFor] = useState<AdminStartup | null>(null);

  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(reload, (e: Error) => {
      setActionError(e.message);
      throw e;
    });
  };
  const changeStage = (s: AdminStartup, stage: Stage) => {
    if (stage === s.stage) return;
    if (stage === "sprint") return setSprintFor(s);
    void act(() => api.setStage(s.slug, stage)).catch(() => undefined);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Startups" actions={<button onClick={() => setCreating(true)} className="btn-lime">+ New startup</button>} />
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data && (
        <section className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th">Startup</th>
                <th className="th">Lead</th>
                <th className="th">Stage</th>
                <th className="th">Milestone</th>
                <th className="th text-right">Team</th>
                <th className="th text-right">Health</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.slug}>
                  <td className="td">
                    <Link href={`/projects/${s.slug}`} className="font-semibold hover:underline">{s.name}</Link>
                    <span className="block max-w-56 truncate text-xs text-muted">{s.tagline}</span>
                  </td>
                  <td className="td">{s.lead ?? "—"}</td>
                  <td className="td">
                    <select
                      value={s.stage}
                      onChange={(e) => changeStage(s, e.target.value as Stage)}
                      className={`rounded-lg px-2 py-1 text-xs font-semibold outline-none ${STAGES[s.stage].tone}`}
                      aria-label={`Stage of ${s.name}`}
                    >
                      {(Object.keys(STAGES) as Stage[]).map((st) => (
                        <option key={st} value={st}>{STAGES[st].label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="td">
                    {s.milestone}
                    {s.sprintWeek && <span className="block text-xs text-muted">Week {s.sprintWeek} of 8</span>}
                    {s.voteOutcome && <span className="block text-xs text-alert-ink">Vote leaning: {s.voteOutcome}</span>}
                  </td>
                  <td className="td text-right font-mono">{s.teamSize}</td>
                  <td className="td text-right">
                    <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${healthTone(s.health.score)}`} title={s.health.label}>
                      {s.health.score}
                    </span>
                  </td>
                  <td className="td text-right whitespace-nowrap">
                    {s.stage === "vote" && s.voteOutcome && (
                      <button
                        onClick={() => (s.voteOutcome === "continue" ? setSprintFor(s) : changeStage(s, "stopped"))}
                        className="btn-dark mr-1.5 px-3 py-1 text-xs"
                      >
                        Close vote
                      </button>
                    )}
                    <button
                      onClick={() => void act(() => api.updateStartup(s.slug, { isPublic: !s.isPublic })).catch(() => undefined)}
                      className="btn-line mr-1.5 px-3 py-1 text-xs"
                      title="Show or hide the public startup page"
                    >
                      {s.isPublic ? "Public" : "Private"}
                    </button>
                    <button onClick={() => setCodeFor(s)} className="btn-line mr-1.5 px-3 py-1 text-xs">
                      {s.hasInvestorRoom ? "Investor room ✓" : "Investor room"}
                    </button>
                    {s.isPublic && (
                      <Link href={`/s/${s.slug}`} className="text-xs font-semibold underline">Public page</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <NewStartup open={creating} onClose={() => setCreating(false)} onCreated={() => void reload()} />
      <StartSprint startup={sprintFor} onClose={() => setSprintFor(null)} onDone={() => void reload()} />
      <InvestorCode startup={codeFor} onClose={() => setCodeFor(null)} onDone={() => void reload()} />
    </div>
  );
}

function NewStartup({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const fetcher = useCallback(() => (open ? api.members({}) : Promise.resolve(null)), [open]);
  const { data: members } = useResource(fetcher);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Modal open={open} onClose={onClose} title="New startup">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const get = (k: string) => String(f.get(k) ?? "");
          setBusy(true);
          setError(null);
          api
            .createStartup({
              name: get("name"),
              slug: get("slug"),
              tagline: get("tagline"),
              leadId: get("leadId"),
              milestoneType: get("milestoneType"),
              milestoneTitle: get("milestoneTitle"),
            })
            .then(
              () => {
                onCreated();
                onClose();
              },
              (err: Error) => setError(err.message),
            )
            .finally(() => setBusy(false));
        }}
        className="space-y-3"
      >
        <p className="text-sm text-muted">For a startup brought in from outside. Pitches become startups on their own from the pitch board.</p>
        <Field label="Name"><input name="name" required maxLength={80} className="input" /></Field>
        <Field label="Web address" hint="Lowercase letters, numbers and dashes, e.g. route-buddy">
          <input name="slug" required pattern="[a-z0-9-]{2,40}" className="input" />
        </Field>
        <Field label="One-line description"><input name="tagline" required maxLength={200} className="input" /></Field>
        <Field label="Lead">
          <select name="leadId" required className="input">
            {members?.members.filter((m) => m.role !== "observer").map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.startupCount}/{m.maxStartups})</option>
            ))}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Milestone type">
            <select name="milestoneType" className="input">
              {MILESTONE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="First milestone"><input name="milestoneTitle" required maxLength={200} className="input" /></Field>
        </div>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-line">Cancel</button>
          <button disabled={busy} className="btn-dark">{busy ? "Creating…" : "Create startup"}</button>
        </div>
      </form>
    </Modal>
  );
}

function StartSprint({ startup, onClose, onDone }: { startup: AdminStartup | null; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal open={!!startup} onClose={onClose} title={`Start a new sprint · ${startup?.name ?? ""}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!startup) return;
          const title = String(new FormData(e.currentTarget).get("milestone") ?? "");
          setError(null);
          api.setStage(startup.slug, "sprint", title).then(
            () => {
              onDone();
              onClose();
            },
            (err: Error) => setError(err.message),
          );
        }}
        className="space-y-3"
      >
        <p className="text-sm text-muted">The new sprint runs 8 weeks. Its tasks start empty.</p>
        <Field label="Milestone for this sprint"><input name="milestone" required maxLength={200} className="input" /></Field>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-line">Cancel</button>
          <button className="btn-lime">Start sprint</button>
        </div>
      </form>
    </Modal>
  );
}

function InvestorCode({ startup, onClose, onDone }: { startup: AdminStartup | null; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const save = (code: string) => {
    if (!startup) return;
    setError(null);
    api.updateStartup(startup.slug, { investorCode: code }).then(
      () => {
        onDone();
        onClose();
      },
      (err: Error) => setError(err.message),
    );
  };
  return (
    <Modal open={!!startup} onClose={onClose} title={`Investor room · ${startup?.name ?? ""}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(String(new FormData(e.currentTarget).get("code") ?? ""));
        }}
        className="space-y-3"
      >
        <p className="text-sm text-muted">
          Investors open the room at /s/{startup?.slug}/investors with this code. Codes are stored hashed, so set a new one to change it.
        </p>
        <Field label="New access code" hint="At least 8 characters">
          <input name="code" required minLength={8} maxLength={60} autoComplete="off" className="input" />
        </Field>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-between gap-2">
          {startup?.hasInvestorRoom ? (
            <button type="button" onClick={() => save("")} className="text-sm font-semibold text-alert-ink underline">Close the room</button>
          ) : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-line">Cancel</button>
            <button className="btn-dark">Save code</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
