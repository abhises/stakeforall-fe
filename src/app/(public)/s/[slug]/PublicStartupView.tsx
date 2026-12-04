"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { PublicBar } from "@/components/public/PublicBar";
import { Avatar, ErrorBox, Field, Loading, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { num, shortDate } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { PublicStartup } from "@/lib/types";

const MILESTONE_STATE = {
  hit: ["Hit", "bg-lime"],
  in_progress: ["In progress", "bg-ink text-white"],
  next: ["Next", "bg-paper text-muted ring-1 ring-line"],
} as const;

export function PublicStartupView({ slug }: { slug: string }) {
  const fetcher = useCallback(() => api.publicStartup(slug), [slug]);
  const { data: s, error } = useResource(fetcher);
  const [applying, setApplying] = useState<PublicStartup["openRoles"][number] | null>(null);
  const [copied, setCopied] = useState(false);

  const share = () => {
    const url = window.location.href;
    if (navigator.share) void navigator.share({ title: s?.name, url }).catch(() => undefined);
    else void navigator.clipboard.writeText(url).then(() => setCopied(true));
  };

  return (
    <div className="min-h-screen bg-paper">
      <PublicBar />
      <main className="mx-auto max-w-6xl px-5 py-10">
        {error && (
          <div className="mx-auto max-w-md py-16 text-center">
            <p className="text-xl font-bold">This startup page isn&apos;t public.</p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <Link href="/" className="btn-dark mt-5">Go to Stakeforall</Link>
          </div>
        )}
        {!s && !error && <Loading />}
        {s && (
          <>
            <p className="eyebrow">
              {s.sprintWeek ? `Sprint ${s.sprintNumber} · week ${s.sprintWeek} of ${s.sprintWeeks}` : s.stage === "company" ? "Its own company" : `Sprint ${s.sprintNumber}`}
            </p>
            <h1 className="mt-2 text-5xl font-bold tracking-tight">{s.name}</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted">{s.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {s.openRoles.length > 0 && <a href="#roles" className="btn-dark">See open roles</a>}
              <button onClick={share} className="btn-line">{copied ? "Link copied ✓" : "Share page"}</button>
              {s.hasInvestorRoom && <Link href={`/s/${s.slug}/investors`} className="btn-line">Investor room</Link>}
            </div>

            <dl className="mt-10 grid gap-3 sm:grid-cols-4">
              {[
                ["Team", `${s.teamSize} people`],
                ["Hours built", num(s.hoursBuilt)],
                ["Sprints", String(s.sprintNumber)],
                ["Next milestone", s.nextMilestone ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="card p-4">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="mt-1 text-xl font-semibold">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-8">
                {s.description && (
                  <section>
                    <h2 className="section-label">What we&apos;re building</h2>
                    <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
                      {s.description.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
                    </div>
                  </section>
                )}
                <section>
                  <h2 className="section-label">Milestones</h2>
                  <ol className="mt-3 space-y-2">
                    {s.milestones.map((m, i) => (
                      <li key={i} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-line">
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${MILESTONE_STATE[m.state][1]}`}>{MILESTONE_STATE[m.state][0]}</span>
                        <span className="flex-1 font-medium">{m.title}</span>
                        {m.date && <span className="text-xs text-muted">{m.state === "hit" ? "" : "by "}{shortDate(m.date)}</span>}
                      </li>
                    ))}
                  </ol>
                </section>
                <section>
                  <h2 className="section-label">Roadmap</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {(["now", "next", "later"] as const).map((c) => (
                      <div key={c} className="rounded-xl bg-white p-4 ring-1 ring-line">
                        <h3 className="font-bold capitalize">{c}</h3>
                        <ul className="mt-2 space-y-1.5 text-sm">
                          {s.roadmap[c].map((t) => <li key={t}>{t}</li>)}
                          {s.roadmap[c].length === 0 && <li className="text-muted">—</li>}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h2 className="section-label">The team</h2>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {s.team.map((t) => (
                      <li key={t.name} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-line">
                        <Avatar initials={t.initials} dark={t.isLead} />
                        <span>
                          <span className="block font-semibold">{t.name}</span>
                          <span className="text-xs text-muted">{t.role}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <aside>
                {s.openRoles.length > 0 && (
                  <section id="roles" className="rounded-2xl bg-ink p-6 text-white">
                    <h2 className="text-xl font-bold">Open roles</h2>
                    <p className="mt-1 text-sm text-white/60">Paid in points and a share of the profit. Work from anywhere.</p>
                    <ul className="mt-4 space-y-3">
                      {s.openRoles.map((r) => (
                        <li key={r.id} className="flex items-center gap-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
                          <span className="flex-1">
                            <span className="block font-semibold">{r.title}</span>
                            <span className="text-xs text-white/60">{r.detail} · {r.hoursPerWeek}</span>
                          </span>
                          <button onClick={() => setApplying(r)} className="btn-lime py-1.5">Apply</button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </aside>
            </div>

            <footer className="mt-14 border-t border-line pt-6 text-sm text-muted">
              {s.name} is built on Stakeforall: {Math.round(s.ownedByBuilders * 100)}% owned by the people who build it ·{" "}
              <span className="font-mono">stakeforall.com/s/{s.slug}</span>
            </footer>
            <ApplyModal slug={s.slug} role={applying} onClose={() => setApplying(null)} />
          </>
        )}
      </main>
    </div>
  );
}

function ApplyModal({ slug, role, onClose }: { slug: string; role: PublicStartup["openRoles"][number] | null; onClose: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setState("idle");
    setError(null);
    onClose();
  };
  return (
    <Modal open={!!role} onClose={close} title={`Apply: ${role?.title ?? ""}`}>
      {state === "sent" ? (
        <div className="space-y-4">
          <p>Thanks! An admin reviews applications within a few days and emails you.</p>
          <button onClick={close} className="btn-dark">Close</button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!role) return;
            const f = new FormData(e.currentTarget);
            setState("busy");
            setError(null);
            api
              .applyForRole(slug, { roleId: role.id, name: String(f.get("name")), email: String(f.get("email")), note: String(f.get("note") ?? "") })
              .then(
                () => setState("sent"),
                (err: Error) => {
                  setError(err.message);
                  setState("idle");
                },
              );
          }}
          className="space-y-3"
        >
          <p className="text-sm text-muted">{role?.detail} · {role?.hoursPerWeek}</p>
          <Field label="Your name"><input name="name" required maxLength={80} autoComplete="name" className="input" /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={200} autoComplete="email" className="input" /></Field>
          <Field label="Why you? (optional)"><textarea name="note" maxLength={1000} rows={3} className="input" /></Field>
          {error && <ErrorBox error={error} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} className="btn-line">Cancel</button>
            <button disabled={state === "busy"} className="btn-dark">{state === "busy" ? "Sending…" : "Send application"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
