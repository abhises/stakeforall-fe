"use client";

import { Authed } from "@/components/app/AppShell";
import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { Empty, ErrorBox, Field, Loading, Modal, PageHeader, StageBadge } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { eur, mult, num, pct, pts, shortDate, SPLIT, today } from "@/lib/format";
import { usePaged, useResource } from "@/lib/hooks";
import type { Expense, LogKind, Wallet } from "@/lib/types";
import { PointsChart } from "./PointsChart";

const KIND_LABEL: Record<LogKind, string> = {
  hours: "Logged hours",
  help: "Help request",
  review: "Review work",
  prior_work: "Prior work",
};

export default function Page() {
  return (
    <Authed>
      <WalletPage />
    </Authed>
  );
}

function WalletPage() {
  const { data: w, error, reload } = useResource(api.wallet);
  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!w) return <Loading />;
  const companies = w.stakes.filter((s) => s.stage === "company");
  const defaultSlug = (companies[0] ?? w.stakes[0])?.slug ?? "";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Wallet" title="Points and ownership" />
      <Summary w={w} />
      <Stakes w={w} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {defaultSlug && <CapTableCard stakes={w.stakes} initial={defaultSlug} />}
        {defaultSlug && <PayoutSimulator stakes={w.stakes} initial={defaultSlug} />}
      </div>
      <Ledger stakes={w.stakes} />
      <Expenses />
    </div>
  );
}

function Summary({ w }: { w: Wallet }) {
  return (
    <section className="grid grid-cols-1 gap-8 rounded-2xl bg-ink p-5 text-white sm:p-7 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Lifetime points</p>
        <p className="mt-2 font-mono text-5xl font-semibold text-lime sm:text-6xl">{num(w.lifetimePoints)}</p>
        <p className="mt-2 text-sm text-white/65">
          +{num(w.thisMonth)} this month · {pct(w.platformShare)} of all points on the platform
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t sm:mt-8 sm:gap-4 border-white/15 pt-5">
          {[
            ["Hours", `${num(w.hours)}h`],
            ["Avg. skill", mult(w.avgSkill)],
            ["Tenure", mult(w.tenure)],
          ].map(([l, v]) => (
            <div key={l}>
              <dt className="text-xs text-white/50">{l}</dt>
              <dd className="mt-1 font-mono text-lg font-semibold sm:text-xl">{v}</dd>
            </div>
          ))}
        </dl>
        {w.nextTenure && (
          <p className="mt-4 text-sm text-white/55">
            Tenure goes up to {mult(w.nextTenure.multiplier)} around{" "}
            {new Date(w.nextTenure.on).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}, after{" "}
            {w.nextTenure.afterMonths} active months.
          </p>
        )}
      </div>
      <PointsChart months={w.months} />
    </section>
  );
}

function Stakes({ w }: { w: Wallet }) {
  return (
    <section className="card overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <h2 className="text-lg font-bold">Your stake in each startup</h2>
        <p className="text-sm text-muted">
          Team share = your points on that startup × {pct(SPLIT.team, 0)}. Member pool = your share of all points × {pct(SPLIT.allMembers, 0)}.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Startup</th>
              <th className="th text-right">Your points</th>
              <th className="th text-right">Team share</th>
              <th className="th text-right">Member pool</th>
              <th className="th text-right">You own</th>
            </tr>
          </thead>
          <tbody>
            {w.stakes.map((s) => (
              <tr key={s.slug}>
                <td className="td">
                  <Link href={`/projects/${s.slug}`} className="mr-2 font-semibold hover:underline">{s.name}</Link>
                  <StageBadge stage={s.stage} />
                </td>
                <td className="td text-right font-mono">{pts(s.yourPoints)}</td>
                <td className="td text-right font-mono">{pct(s.teamShare)}</td>
                <td className="td text-right font-mono">{pct(s.memberPool)}</td>
                <td className="td text-right">
                  <span className="rounded-md bg-lime px-2 py-0.5 font-mono text-xs font-semibold">{pct(s.youOwn)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StartupSelect({ stakes, value, onChange }: { stakes: Wallet["stakes"]; value: string; onChange: (s: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input w-auto max-w-[55%] py-1.5" aria-label="Startup">
      {stakes.map((s) => (
        <option key={s.slug} value={s.slug}>{s.name}</option>
      ))}
    </select>
  );
}

function CapTableCard({ stakes, initial }: { stakes: Wallet["stakes"]; initial: string }) {
  const [slug, setSlug] = useState(initial);
  const fetcher = useCallback(() => api.capTable(slug), [slug]);
  const { data, error } = useResource(fetcher);
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Cap table</h2>
        <StartupSelect stakes={stakes} value={slug} onChange={setSlug} />
      </div>
      {error && <ErrorBox error={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {/* Ownership as one bar: team members by points, then the member pool and growth. You are lime. */}
          <div className="mt-4 flex h-6 gap-0.5 overflow-hidden rounded-md" role="img" aria-label="Ownership split, listed below">
            {data.rows.map((r) => (
              <span key={r.memberId} title={`${r.name} ${pct(r.ownership)}`} className={r.isYou ? "bg-lime" : "bg-ink"} style={{ width: `${r.ownership * 100}%` }} />
            ))}
            {data.rows.length === 0 && <span className="bg-line" style={{ width: `${SPLIT.team * 100}%` }} title="Team, no points yet" />}
            <span className="bg-bar" style={{ width: `${data.memberPool * 100}%` }} title="Member pool" />
            <span className="bg-line" style={{ width: `${data.growth * 100}%` }} title="Growth" />
          </div>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.memberId} className={r.isYou ? "font-semibold" : ""}>
                  <td className="py-1.5">
                    <span className={`mr-2 inline-block size-2.5 rounded-sm ${r.isYou ? "bg-lime ring-1 ring-ink/20" : "bg-ink"}`} aria-hidden />
                    {r.name}
                    {r.isYou && " (you)"}
                  </td>
                  <td className="py-1.5 text-right font-mono text-xs text-muted">{pts(r.points)} pts</td>
                  <td className="w-20 py-1.5 text-right font-mono">{pct(r.ownership)}</td>
                </tr>
              ))}
              <tr className="border-t border-line">
                <td className="pt-2"><span className="mr-2 inline-block size-2.5 rounded-sm bg-bar" aria-hidden />Member pool (all members)</td>
                <td />
                <td className="pt-2 text-right font-mono">{pct(data.memberPool, 0)}</td>
              </tr>
              <tr>
                <td className="py-1.5"><span className="mr-2 inline-block size-2.5 rounded-sm bg-line" aria-hidden />Growth (Stakeforall umbrella)</td>
                <td />
                <td className="py-1.5 text-right font-mono">{pct(data.growth, 0)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function PayoutSimulator({ stakes, initial }: { stakes: Wallet["stakes"]; initial: string }) {
  const [slug, setSlug] = useState(initial);
  const fetcher = useCallback(() => api.payout(slug), [slug]);
  const { data, error } = useResource(fetcher);
  const [profitBySlug, setProfitBySlug] = useState<Record<string, number>>({});
  const profit = profitBySlug[slug] ?? data?.lastMonthProfit ?? 0;
  const fromTeam = data ? profit * SPLIT.team * data.teamShare : 0;
  const fromMembers = data ? profit * SPLIT.allMembers * data.lifetimeShare : 0;
  const total = fromTeam + fromMembers;

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Payout simulator</h2>
        <StartupSelect stakes={stakes} value={slug} onChange={setSlug} />
      </div>
      {error && <ErrorBox error={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <label className="mt-5 block">
            <span className="flex justify-between text-sm">
              <span className="text-muted">Monthly profit</span>
              <span className="font-mono font-semibold">{eur(profit)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={20000}
              step={100}
              value={profit}
              onChange={(e) => setProfitBySlug((m) => ({ ...m, [slug]: Number(e.target.value) }))}
              className="mt-2 w-full accent-ink"
            />
          </label>
          <dl className="mt-4 divide-y divide-line text-sm">
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-muted">From the team&apos;s {pct(SPLIT.team, 0)} <span className="text-xs">(you have {pct(data.teamShare)} of team points)</span></dt>
              <dd className="font-mono">{eur(fromTeam)}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-muted">From the members&apos; {pct(SPLIT.allMembers, 0)} <span className="text-xs">(you have {pct(data.lifetimeShare)} of all points)</span></dt>
              <dd className="font-mono">{eur(fromMembers)}</dd>
            </div>
          </dl>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-white">
            <span className="text-sm">You get per month</span>
            <span className="font-mono text-2xl font-semibold text-lime">{eur(total)}</span>
          </div>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">
            ≈ {eur(total * 12)} a year · invoiced through your own company
          </p>
        </>
      )}
    </section>
  );
}

function Ledger({ stakes }: { stakes: Wallet["stakes"] }) {
  const [q, setQ] = useState("");
  const [project, setProject] = useState("");
  const [kind, setKind] = useState("");
  const params = { q: q.trim() || undefined, project: project || undefined, kind: kind || undefined };
  const fetcher = useCallback(
    (offset: number, limit: number) => api.ledger({ q: q.trim() || undefined, project: project || undefined, kind: kind || undefined }, offset, limit),
    [q, project, kind],
  );
  const { data, error, loader, total, extra } = usePaged(fetcher);
  const entries = data ?? [];
  const totals = extra?.totals ?? { hours: 0, points: 0 };

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-5 pt-5 pb-3">
        <h2 className="mr-auto w-full text-lg font-bold sm:w-auto">Points ledger</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="input w-full py-1.5 sm:w-44" aria-label="Search ledger" />
        <select value={project} onChange={(e) => setProject(e.target.value)} className="input min-w-0 flex-1 py-1.5 sm:w-40 sm:flex-none" aria-label="Startup">
          <option value="">All startups</option>
          {stakes.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="input min-w-0 flex-1 py-1.5 sm:w-40 sm:flex-none" aria-label="Type">
          <option value="">All types</option>
          {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <a href={api.ledgerCsvUrl(params)} className="btn-line py-1.5">Export CSV</a>
      </div>
      {error && <ErrorBox error={error} />}
      {!data && !error && <Loading />}
      {data && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th">Date</th>
                <th className="th">Startup</th>
                <th className="th">What</th>
                <th className="th text-right">Hours</th>
                <th className="th text-right">× Skill</th>
                <th className="th text-right">× Tenure</th>
                <th className="th text-right">Points</th>
                <th className="th">Approved by</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((l) => (
                <tr key={l.id} className={l.status === "approved" ? "" : "text-muted"}>
                  <td className="td font-mono text-xs whitespace-nowrap">{shortDate(l.date)}</td>
                  <td className="td">{l.project.name}</td>
                  <td className="td">
                    {l.note}
                    <span className="block text-xs text-muted">{KIND_LABEL[l.kind]} · {l.skill}</span>
                    {l.adminNote && (
                      <span className={`mt-1 block rounded-md px-2 py-1 text-xs ${l.status === "questioned" ? "bg-alert text-alert-ink" : "bg-paper text-ink"}`}>
                        Admin: {l.adminNote}
                      </span>
                    )}
                  </td>
                  <td className="td text-right font-mono">{l.hours}</td>
                  <td className="td text-right font-mono">{mult(l.skillMultiplier)}</td>
                  <td className="td text-right font-mono">{mult(l.tenureMultiplier)}</td>
                  <td className="td text-right font-mono font-semibold">{l.status === "rejected" || l.status === "questioned" ? "–" : `+${pts(l.points)}`}</td>
                  <td className="td text-xs">
                    {l.status === "pending" ? <span className="chip">Waiting</span> : l.status === "questioned" ? <span className="chip">Questioned</span> : l.status === "rejected" ? "Rejected" : l.approvedBy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <LoadMore {...loader} noun="entries" className="border-t border-line" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              {entries.length} of {total} entries shown · {num(totals.hours)}h → +{pts(totals.points)} pts approved
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

const EXPENSE_STATUS: Record<Expense["status"], [string, string]> = {
  paid: ["Paid", "bg-lime"],
  approved: ["Approved", "bg-ink text-white"],
  waiting: ["Waiting for lead", "bg-paper text-muted"],
  rejected: ["Rejected", "bg-alert text-alert-ink"],
};

function Expenses() {
  const me = useSession();
  const { data, error, reload, loader } = usePaged(api.expenses, 10);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setFormError(null);
    try {
      await api.claimExpense(String(f.get("project")), {
        title: String(f.get("title")),
        receiptName: String(f.get("receipt")),
        amount: Number(f.get("amount")),
        date: String(f.get("date")),
      });
      setOpen(false);
      await reload();
    } catch (err) {
      setFormError((err as Error).message);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-3">
        <h2 className="text-lg font-bold">Expense claims</h2>
        {me.myProjects.length > 0 && <button onClick={() => setOpen(true)} className="btn-dark py-1.5">+ Claim an expense</button>}
      </div>
      {error && <ErrorBox error={error} />}
      {data && data.length === 0 && <div className="p-5"><Empty>No expense claims yet.</Empty></div>}
      {data && data.length > 0 && (
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Date</th>
              <th className="th">Startup</th>
              <th className="th">What</th>
              <th className="th text-right">Amount</th>
              <th className="th">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.id}>
                <td className="td font-mono text-xs whitespace-nowrap">{shortDate(x.date)}</td>
                <td className="td">{x.project.name}</td>
                <td className="td">
                  {x.title}
                  <span className="block text-xs text-muted">Receipt: {x.receiptName}</span>
                </td>
                <td className="td text-right font-mono">{eur(x.amount)}</td>
                <td className="td">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${EXPENSE_STATUS[x.status][1]}`}>{EXPENSE_STATUS[x.status][0]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <LoadMore {...loader} noun="claims" />
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Claim an expense">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Startup">
            <select name="project" className="input">
              {me.myProjects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="What was it for?">
            <input name="title" required maxLength={200} className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (€)">
              <input name="amount" type="number" min={0.01} step={0.01} required className="input" />
            </Field>
            <Field label="Date">
              <input name="date" type="date" defaultValue={today()} max={today()} required className="input" />
            </Field>
          </div>
          <Field label="Receipt file name" hint="The lead approves it from the shared budget.">
            <input name="receipt" required maxLength={200} placeholder="receipt.pdf" className="input" />
          </Field>
          {formError && <ErrorBox error={formError} />}
          <button className="btn-dark w-full">Send claim</button>
        </form>
      </Modal>
    </section>
  );
}
