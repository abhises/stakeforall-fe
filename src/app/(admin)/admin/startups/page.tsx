"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { ErrorBox, Field, Loading, Modal, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api, fieldErrors } from "@/lib/api";
import { MILESTONE_TYPES, STAGES } from "@/lib/format";
import { usePaged, useResource } from "@/lib/hooks";
import type { AdminStartup, MemberCard, Stage } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Startups />
    </AdminOnly>
  );
}

const healthTone = (score: number) => (score >= 80 ? "bg-lime" : score >= 65 ? "bg-lime-soft" : "bg-alert text-alert-ink");

function Startups() {
  const { data, error, reload, loader } = usePaged(api.adminStartups);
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
                    {s.sprintWeek && <span className="block text-xs text-muted">Week {s.sprintWeek} of 26</span>}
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
          <LoadMore {...loader} noun="startups" />
        </section>
      )}

      <NewStartup open={creating} onClose={() => setCreating(false)} onCreated={() => void reload()} takenSlugs={data?.map((s) => s.slug) ?? []} />
      <StartSprint startup={sprintFor} onClose={() => setSprintFor(null)} onDone={() => void reload()} />
      <InvestorCode startup={codeFor} onClose={() => setCodeFor(null)} onDone={() => void reload()} />
    </div>
  );
}

type StartupForm = { name: string; slug: string; tagline: string; leadId: string; milestoneType: string; milestoneTitle: string };
type StartupField = keyof StartupForm;

/** "Route Buddy!" → "route-buddy": lowercase, accents dropped, anything else becomes single dashes. */
function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

/** What's wrong with a web address, in words, plus a fixed version to offer when there is one. */
function checkSlug(raw: string, taken: Set<string>): { error?: string; suggestion?: string } {
  const v = raw.trim();
  if (!v) return { error: "Enter a web address, e.g. route-buddy" };
  if (/[.:/]/.test(v)) {
    // Someone typed a domain or URL: keep the name part only.
    const bare = v.replace(/^[a-z]+:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "").replace(/\.[a-z]{2,}$/i, "");
    return { error: "Only the name part goes here: no https://, www or .com", suggestion: slugify(bare) };
  }
  if (/\s/.test(v)) return { error: "No spaces: use dashes between words", suggestion: slugify(v) };
  if (/[A-Z]/.test(v)) return { error: "Use lowercase letters only", suggestion: slugify(v) };
  const bad = [...new Set(v.replace(/[a-z0-9-]/g, ""))].join(" ");
  if (bad) return { error: `Only a–z, 0–9 and dashes are allowed. Remove: ${bad}`, suggestion: slugify(v) };
  if (/^-|-$/.test(v)) return { error: "Can't start or end with a dash", suggestion: slugify(v) };
  if (v.includes("--")) return { error: "Use single dashes, not --", suggestion: slugify(v) };
  if (v.length < 2) return { error: "Use at least 2 characters" };
  if (v.length > 40) return { error: `Use at most 40 characters (now ${v.length})`, suggestion: slugify(v) };
  if (taken.has(v)) return { error: "Another startup already uses this web address" };
  return {};
}

function validateStartup(v: StartupForm, taken: Set<string>, members: MemberCard[] | undefined): Partial<Record<StartupField, string>> {
  const e: Partial<Record<StartupField, string>> = {};
  if (!v.name.trim()) e.name = "Enter the startup's name";
  else if (v.name.trim().length > 80) e.name = `Keep the name under 80 characters (now ${v.name.trim().length})`;
  const slug = checkSlug(v.slug, taken).error;
  if (slug) e.slug = slug;
  if (!v.tagline.trim()) e.tagline = "Enter one line on what the startup does";
  else if (v.tagline.trim().length > 200) e.tagline = `Keep it under 200 characters (now ${v.tagline.trim().length})`;
  const lead = members?.find((m) => m.id === v.leadId);
  if (!v.leadId) e.leadId = "Pick a lead";
  else if (lead && lead.startupCount >= lead.maxStartups)
    e.leadId = `${lead.name} is already on ${lead.maxStartups} startups, the most allowed. Pick someone else.`;
  if (!v.milestoneTitle.trim()) e.milestoneTitle = "Enter the first milestone, e.g. 10 paying customers";
  else if (v.milestoneTitle.trim().length > 200) e.milestoneTitle = "Keep it under 200 characters";
  return e;
}

function NewStartup({ open, onClose, onCreated, takenSlugs }: { open: boolean; onClose: () => void; onCreated: () => void; takenSlugs: string[] }) {
  return (
    <Modal open={open} onClose={onClose} title="New startup">
      {/* Rendered only while open, so every opening starts with a clean form. */}
      <NewStartupForm onClose={onClose} onCreated={onCreated} takenSlugs={takenSlugs} />
    </Modal>
  );
}

function NewStartupForm({ onClose, onCreated, takenSlugs }: { onClose: () => void; onCreated: () => void; takenSlugs: string[] }) {
  const fetcher = useCallback(() => api.members({}), []);
  const { data } = useResource(fetcher);
  const members = data?.members.filter((m) => m.role !== "observer");
  const taken = useMemo(() => new Set(takenSlugs), [takenSlugs]);

  const [values, setValues] = useState<StartupForm>({
    name: "",
    slug: "",
    tagline: "",
    leadId: "",
    milestoneType: MILESTONE_TYPES[0].value,
    milestoneTitle: "",
  });
  const [slugEdited, setSlugEdited] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<StartupField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Partial<Record<StartupField, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Default the lead to the first member with room for another startup.
  const leadId = values.leadId || members?.find((m) => m.startupCount < m.maxStartups)?.id || "";
  const current = { ...values, leadId };
  const clientErrors = validateStartup(current, taken, members);
  const slugCheck = checkSlug(current.slug, taken);

  /** Errors show once a field has been left or the form submitted; a server error shows until that field changes. */
  const errorFor = (f: StartupField) => serverErrors[f] ?? (touched[f] || submitted ? clientErrors[f] : undefined);
  const set = (f: StartupField, v: string) => {
    setValues((old) => {
      const next = { ...old, [f]: v };
      // Until the admin edits the web address, it follows the name.
      if (f === "name" && !slugEdited) next.slug = slugify(v);
      return next;
    });
    if (f === "slug") setSlugEdited(true);
    setServerErrors((e) => ({ ...e, [f]: undefined, ...(f === "name" && !slugEdited ? { slug: undefined } : {}) }));
  };
  const blur = (f: StartupField) => () => setTouched((t) => ({ ...t, [f]: true }));
  const input = (f: StartupField) => ({
    name: f,
    value: current[f],
    onChange: (e: { target: { value: string } }) => set(f, e.target.value),
    onBlur: blur(f),
    "aria-invalid": errorFor(f) ? true : undefined,
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    const first = (Object.keys(clientErrors) as StartupField[])[0];
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setBusy(true);
    api
      .createStartup({ ...current, name: current.name.trim(), slug: current.slug.trim(), tagline: current.tagline.trim(), milestoneTitle: current.milestoneTitle.trim() })
      .then(
        () => {
          onCreated();
          onClose();
        },
        (err: Error) => {
          const fields = fieldErrors(err) as Partial<Record<StartupField, string>>;
          setServerErrors(fields);
          // Field errors show under their input; anything else shows at the bottom.
          if (!Object.keys(fields).length) setError(err.message);
        },
      )
      .finally(() => setBusy(false));
  }

  const slugError = errorFor("slug");
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <p className="text-sm text-muted">For a startup brought in from outside. Pitches become startups on their own from the pitch board.</p>
      <Field label="Name" error={errorFor("name")}>
        <input {...input("name")} maxLength={120} autoComplete="off" placeholder="Route Buddy" className="input" />
      </Field>
      <Field
        label="Web address"
        error={slugError}
        hint={
          <>
            Its page will be at <span className="font-mono text-ink">/s/{current.slug.trim() || "route-buddy"}</span>. Lowercase letters, numbers and dashes.
          </>
        }
      >
        <input {...input("slug")} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="route-buddy" className="input font-mono" />
      </Field>
      {slugError && slugCheck.suggestion && slugCheck.suggestion.length >= 2 && slugCheck.suggestion !== current.slug && (
        <button type="button" onClick={() => set("slug", slugCheck.suggestion!)} className="-mt-1 text-xs font-semibold underline underline-offset-4">
          Use “{slugCheck.suggestion}” instead
        </button>
      )}
      <Field label="One-line description" error={errorFor("tagline")}>
        <input {...input("tagline")} maxLength={240} placeholder="Route planner for bike couriers" className="input" />
      </Field>
      <Field label="Lead" error={errorFor("leadId")} hint="Members already on the most startups allowed can't lead a new one.">
        <select {...input("leadId")} className="input">
          {!members && <option value="">Loading members…</option>}
          {members?.map((m) => {
            const full = m.startupCount >= m.maxStartups;
            return (
              <option key={m.id} value={m.id} disabled={full}>
                {m.name} ({m.startupCount}/{m.maxStartups}){full ? " · full" : ""}
              </option>
            );
          })}
        </select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Milestone type">
          <select {...input("milestoneType")} className="input">
            {MILESTONE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="First milestone" error={errorFor("milestoneTitle")}>
          <input {...input("milestoneTitle")} maxLength={240} placeholder="10 paying customers" className="input" />
        </Field>
      </div>
      {error && <ErrorBox error={error} />}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="btn-line">Cancel</button>
        <button disabled={busy} className="btn-dark">{busy ? "Creating…" : "Create startup"}</button>
      </div>
    </form>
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
        <p className="text-sm text-muted">The new sprint runs 6 months. Its tasks start empty.</p>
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
