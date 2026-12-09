"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MonthlyBars } from "@/components/charts/MonthlyBars";
import { PublicBar } from "@/components/public/PublicBar";
import { ErrorBox, Modal } from "@/components/ui";
import { useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { eur, num, pct, shortDate } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { InvestorRoom } from "@/lib/types";

export function InvestorRoomView({ slug }: { slug: string }) {
  const t = useT();
  const router = useRouter();
  const { data: startups } = useResource(api.publicStartups);
  // The code lives only in memory: reloading the page locks the room again.
  const [code, setCode] = useState("");
  const [room, setRoom] = useState<InvestorRoom | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [doc, setDoc] = useState<{ title: string; body: string } | null>(null);
  const name = startups?.find((s) => s.slug === slug)?.name ?? slug;

  return (
    <div className="min-h-screen bg-paper">
      <PublicBar>
        {startups && startups.length > 1 && (
          <select
            value={slug}
            onChange={(e) => router.push(`/s/${e.target.value}/investors`)}
            className="rounded-full bg-white/10 px-3 py-2 text-sm text-white ring-1 ring-white/20"
            aria-label={t("Switch startup")}
          >
            {startups.map((s) => <option key={s.slug} value={s.slug} className="text-ink">{s.name}</option>)}
          </select>
        )}
        <Link href={`/s/${slug}`} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/10">{t("Public page")}</Link>
      </PublicBar>
      <main className="mx-auto max-w-5xl px-5 py-10">
        {!room ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              api
                .investorRoom(slug, code)
                .then(setRoom, (err: Error) => setError(err.message))
                .finally(() => setBusy(false));
            }}
            className="card mx-auto mt-10 max-w-md p-8 text-center"
          >
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-ink text-xl text-lime" aria-hidden>🔒</span>
            <h1 className="mt-4 text-2xl font-bold">{t("{name} investor room", { name })}</h1>
            <p className="mt-2 text-sm text-muted">{t("Numbers, cap table and documents for invited investors. Ask the team for the access code.")}</p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              type="password"
              required
              autoComplete="off"
              placeholder={t("Access code")}
              aria-label={t("Access code")}
              className="input mt-5 text-center"
            />
            {error && <div className="mt-3 text-left"><ErrorBox error={error} /></div>}
            <button disabled={busy} className="btn-dark mt-4 w-full">{busy ? t("Opening…") : t("Open the room")}</button>
          </form>
        ) : (
          <Room room={room} onOpenDoc={(id) => api.investorDocument(slug, id, code).then(setDoc, (e: Error) => setError(e.message))} onLock={() => { setRoom(null); setCode(""); }} />
        )}
        {room && error && <div className="mt-4"><ErrorBox error={error} /></div>}
        <Modal open={!!doc} onClose={() => setDoc(null)} title={doc?.title ?? ""}>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{doc?.body}</pre>
        </Modal>
      </main>
    </div>
  );
}

function Room({ room, onOpenDoc, onLock }: { room: InvestorRoom; onOpenDoc: (id: string) => void; onLock: () => void }) {
  const t = useT();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t("Investor room")}</p>
          <h1 className="mt-1 text-4xl font-bold">{room.name}</h1>
          <p className="mt-1 text-muted">{room.tagline}</p>
        </div>
        <button onClick={onLock} className="btn-line">{t("Lock the room")}</button>
      </div>

      <dl className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-4">
        {[
          [t("Profit last month"), eur(room.lastMonthProfit)],
          [t("Budget left"), eur(room.budgetLeft)],
          [t("Hours built"), num(room.hoursBuilt)],
          [t("Team"), t("{n} people", { n: room.teamSize })],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-1 font-mono text-2xl font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold">{t("Hours per month")}</h2>
          <div className="mt-4">
            <MonthlyBars title={t("Approved hours per month")} unit="h" data={room.hoursPerMonth.map((m) => ({ month: m.month, value: m.hours }))} />
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">{t("Cap table")}</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {room.capTable.team.map((m) => (
                <tr key={m.name} className="border-b border-line">
                  <td className="py-1.5">{m.name}</td>
                  <td className="py-1.5 text-right font-mono">{pct(m.ownership)}</td>
                </tr>
              ))}
              <tr className="border-b border-line">
                <td className="py-1.5">{t("All Stakeforall members")}</td>
                <td className="py-1.5 text-right font-mono">{pct(room.capTable.memberPool, 0)}</td>
              </tr>
              <tr>
                <td className="py-1.5">{t("Growth fund")}</td>
                <td className="py-1.5 text-right font-mono">{pct(room.capTable.growth, 0)}</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">{t("Milestones hit")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {room.milestonesHit.map((m) => (
              <li key={m.title} className="flex justify-between"><span>{m.title}</span><span className="text-muted">{shortDate(m.date)}</span></li>
            ))}
            {room.milestonesHit.length === 0 && <li className="text-muted">{t("None confirmed yet.")}</li>}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="font-bold">{t("Documents")}</h2>
          <ul className="mt-3 space-y-2">
            {room.documents.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2 text-sm">
                <span><strong>{d.title}</strong><span className="block text-xs text-muted">{d.subtitle}</span></span>
                <button onClick={() => onOpenDoc(d.id)} className="btn-line px-3 py-1 text-xs">{t("Open")}</button>
              </li>
            ))}
            {room.documents.length === 0 && <li className="text-sm text-muted">{t("No documents shared yet.")}</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
