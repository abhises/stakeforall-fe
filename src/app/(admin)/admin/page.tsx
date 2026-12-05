"use client";

import Link from "next/link";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { ErrorBox, Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";

export default function Page() {
  return (
    <AdminOnly>
      <Overview />
    </AdminOnly>
  );
}

const DOT = { alert: "bg-alert-ink", info: "bg-ink", muted: "bg-muted" };

function Overview() {
  const { data, error, reload } = useResource(api.adminOverview);
  const seats = useResource(api.seatRequests);
  const { reload: reloadCounts } = useAdminCounts();

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  const s = data.stats;
  const tiles = [
    { label: "Members", value: s.members, note: s.suspended ? `${s.suspended} suspended` : "None suspended" },
    { label: "Applications", value: s.applications, note: s.applications ? "Waiting for review" : "All reviewed", alert: s.applications > 0 },
    { label: "Startups", value: s.startups, note: `${s.inSprint} in a sprint` },
    { label: "Open votes", value: s.openVotes, note: "Close when the deadline passes" },
    { label: "Project leads", value: s.leads, note: "Manage in Roles" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Overview" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold sm:text-3xl">{t.value}</p>
            <p className={`mt-1 text-xs ${t.alert ? "text-alert-ink" : "text-muted"}`}>{t.note}</p>
          </div>
        ))}
      </div>

      <section className="card mt-6 overflow-hidden">
        <h2 className="px-5 pt-5 pb-3 text-lg font-bold">Needs your attention</h2>
        {data.attention.length === 0 && <p className="px-5 pb-5 text-sm text-muted">Nothing waiting. Nice.</p>}
        <ul className="divide-y divide-line border-t border-line">
          {data.attention.map((a, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5">
              <span className={`size-2 shrink-0 rounded-full ${DOT[a.tone]}`} aria-hidden />
              <span className="min-w-0 flex-1 basis-48 text-sm">{a.text}</span>
              <Link href={a.href} className="btn-line px-3 py-1 text-xs">{a.action}</Link>
            </li>
          ))}
        </ul>
      </section>

      {seats.data && seats.data.length > 0 && (
        <section id="tools" className="card mt-6 overflow-hidden">
          <h2 className="px-5 pt-5 pb-3 text-lg font-bold">Tool seat requests</h2>
          <ul className="divide-y divide-line border-t border-line">
            {seats.data.map((r) => (
              <li key={`${r.toolId}-${r.memberId}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                <span className="min-w-0 flex-1 basis-48 text-sm">
                  <strong>{r.member.name}</strong> asked for a <strong>{r.tool.name}</strong> seat
                </span>
                <button
                  onClick={() => api.grantSeat(r.toolId, r.memberId).then(() => Promise.all([seats.reload(), reload(), reloadCounts()]))}
                  className="btn-lime px-3 py-1 text-xs"
                >
                  Grant seat
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
