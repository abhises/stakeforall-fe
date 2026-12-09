"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { MonthlyBars } from "@/components/charts/MonthlyBars";
import { useLoginRedirect } from "@/components/app/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ErrorBox, Loading, Logo, Pills, StageBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { eur, num, pct } from "@/lib/format";
import { useResource } from "@/lib/hooks";

type Range = "month" | "3months" | "all";

export default function PartnerPage() {
  const { session, logout } = useAuth();
  const router = useRouter();
  useLoginRedirect();

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <Logo href={session?.role === "admin" ? "/admin" : "/partner"} />
            <span className="rounded bg-ink px-2 font-mono text-[10px] leading-5 text-lime">PARTNER PORTAL</span>
          </div>
          {session && (
            <div className="flex items-center gap-3 text-sm">
              {session.role === "admin" && <Link href="/admin" className="font-semibold underline">Back to admin</Link>}
              <span className="text-muted">{session.name} · {session.roleLabel}</span>
              <button onClick={() => logout().then(() => router.replace("/login"))} className="btn-line py-1.5">Log out</button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        {!session ? <Loading /> : session.role === "observer" || session.role === "admin" ? <Report /> : (
          <div className="py-20 text-center">
            <p className="text-xl font-bold">The partner portal is for partner observers.</p>
            <Link href="/members" className="btn-dark mt-4">Back to the member area</Link>
          </div>
        )}
      </main>
    </div>
  );
}

function Report() {
  const [range, setRange] = useState<Range>("3months");
  const fetcher = useCallback(() => api.partnerReport(range), [range]);
  const { data: r, error, reload, setData } = useResource(fetcher);
  const [settingError, setSettingError] = useState<string | null>(null);

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!r) return <Loading />;
  const s = r.stats;
  const maxSkill = Math.max(1, ...r.skillsMix.map((x) => x.people));
  const rangeLabel = { month: "this month", "3months": "the last 3 months", all: "all time" }[range];

  const tiles = [
    { label: "Active members", value: num(s.activeMembers), note: `${s.unemployedAtJoin} were unemployed when they joined` },
    { label: "Hours worked", value: num(s.hoursWorked), note: rangeLabel },
    { label: "Startups", value: num(s.startups), note: s.companies === 1 ? "1 is now its own company" : `${s.companies} are now their own companies` },
    { label: "Found paid work", value: num(s.foundWork), note: rangeLabel },
    { label: "Avg. hours per member", value: num(s.avgHoursPerMemberWeek, 1), note: "per week" },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">For cities, employment programmes and funders</p>
          <h1 className="mt-1 text-3xl font-bold">Impact report</h1>
          <p className="mt-1 text-sm text-muted">Totals only. Individual members are never shown here.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Pills
            options={[
              { id: "month", label: "This month" },
              { id: "3months", label: "3 months" },
              { id: "all", label: "All time" },
            ]}
            value={range}
            onChange={setRange}
          />
          <button onClick={() => window.print()} className="btn-dark">Export report (PDF)</button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{t.value}</p>
            <p className="mt-1 text-xs text-muted">{t.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-5">
          <h2 className="font-bold">Hours worked per month</h2>
          <p className="mb-4 text-xs text-muted">Approved hours across all startups</p>
          <MonthlyBars title="Approved hours per month" unit="h" data={r.hoursPerMonth.map((m) => ({ month: m.month, value: m.hours }))} />
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Outcomes</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            <li className="flex justify-between py-2.5"><span>Members who found paid work</span><strong className="font-mono">{r.outcomes.foundWork}</strong></li>
            <li className="flex justify-between py-2.5"><span>Startups now their own company</span><strong>{r.outcomes.companies.join(", ") || "—"}</strong></li>
            <li className="flex justify-between py-2.5"><span>Their profit last month</span><strong className="font-mono">{eur(r.outcomes.monthlyProfit)}</strong></li>
            <li className="flex justify-between py-2.5">
              <span>Profit split</span>
              <strong className="font-mono">{pct(r.outcomes.split.team, 0)} / {pct(r.outcomes.split.allMembers, 0)} / {pct(r.outcomes.split.growth, 0)}</strong>
            </li>
            <li className="flex justify-between py-2.5"><span>Still active after 3 months</span><strong className="font-mono">{pct(r.outcomes.retention, 0)}</strong></li>
          </ul>
        </section>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.5fr]">
        <section className="card p-5">
          <h2 className="font-bold">Skills mix</h2>
          <p className="mb-3 text-xs text-muted">Members per skill family</p>
          <ul className="space-y-2.5">
            {r.skillsMix.map((x) => (
              <li key={x.family} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
                <span>{x.family}</span>
                <span className="h-2.5 rounded-full bg-paper">
                  <span className="block h-full rounded-full bg-ink" style={{ width: `${(x.people / maxSkill) * 100}%` }} />
                </span>
                <span className="text-right font-mono">{x.people}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card overflow-hidden">
          <h2 className="px-5 pt-5 pb-3 font-bold">Startups</h2>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th">Startup</th>
                <th className="th">Stage</th>
                <th className="th text-right">Team</th>
                <th className="th text-right">Hours</th>
                <th className="th text-right print:hidden" />
              </tr>
            </thead>
            <tbody>
              {r.startups.map((p) => (
                <tr key={p.slug}>
                  <td className="td font-semibold">{p.name}</td>
                  <td className="td"><StageBadge stage={p.stage} /></td>
                  <td className="td text-right font-mono">{p.team}</td>
                  <td className="td text-right font-mono">{num(p.hours)}</td>
                  <td className="td text-right print:hidden">
                    {p.isPublic ? (
                      <Link href={`/s/${p.slug}`} className="text-xs font-semibold underline">Public page</Link>
                    ) : (
                      <span className="text-xs text-muted">Not public yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      </div>

      <section className="card mt-5 flex flex-wrap items-center justify-between gap-3 p-5 print:hidden">
        <div>
          <h2 className="font-bold">Monthly report by email</h2>
          <p className="text-sm text-muted">This report, sent to {r.email} on the first of each month.</p>
          {settingError && <p className="mt-1 text-sm text-alert-ink">{settingError}</p>}
        </div>
        <button
          role="switch"
          aria-checked={r.monthlyReport}
          aria-label="Monthly report by email"
          onClick={() => {
            const next = !r.monthlyReport;
            setSettingError(null);
            setData({ ...r, monthlyReport: next });
            api.partnerSettings(next).catch((e: Error) => {
              setSettingError(e.message);
              setData({ ...r, monthlyReport: !next });
            });
          }}
          className={`relative h-7 w-12 rounded-full transition-colors ${r.monthlyReport ? "bg-ink" : "bg-line"}`}
        >
          <span className={`absolute top-1 size-5 rounded-full transition-all ${r.monthlyReport ? "left-6 bg-lime" : "left-1 bg-white"}`} />
        </button>
      </section>
    </>
  );
}
