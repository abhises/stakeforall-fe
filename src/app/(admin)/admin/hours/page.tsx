"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { HoursReviewModal } from "@/components/app/HoursReviewModal";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { usePaged } from "@/lib/hooks";
import type { AdminHours } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Hours />
    </AdminOnly>
  );
}

const VIEWS = [
  { id: "flagged", label: "Needs a look" },
  { id: "questioned", label: "Questioned" },
  { id: "all", label: "All hours" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const STATUS: Record<AdminHours["status"], [string, string]> = {
  pending: ["Waiting for lead", "bg-paper text-muted"],
  approved: ["Approved", "bg-ink text-white"],
  questioned: ["Questioned", "bg-alert text-alert-ink"],
  rejected: ["Rejected", "bg-paper text-muted line-through"],
};

function Hours() {
  const [view, setView] = useState<View>("flagged");
  const fetcher = useCallback((offset: number, limit: number) => api.adminHours(view, offset, limit), [view]);
  const { data, error, reload, loader } = usePaged(fetcher);
  const { counts, reload: reloadCounts } = useAdminCounts();
  const [reviewing, setReviewing] = useState<AdminHours | null>(null);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Hours" />
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
          <p className="max-w-2xl text-sm text-muted">
            1 approved hour is 1 point. No one can log more than 10 h on one day, and any day that reaches 10 h shows up
            under Needs a look. You (or the project lead) can change the hours, ask the member about them (no points until
            someone decides) or reject them. The member is told every time.
          </p>
          <div className="flex gap-1.5" role="tablist" aria-label="Which hours">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                role="tab"
                aria-selected={view === v.id}
                onClick={() => setView(v.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${view === v.id ? "bg-ink text-white ring-ink" : "ring-line hover:bg-paper"}`}
              >
                {v.label}
                {v.id === "flagged" && counts?.hours ? <span className="ml-1 text-lime">{counts.hours}</span> : null}
              </button>
            ))}
          </div>
        </div>
        {error && <div className="p-5"><ErrorBox error={error} /></div>}
        {!data && !error && <Loading />}
        {data?.length === 0 && (
          <div className="p-5">
            <Empty>{view === "flagged" ? "Nothing to look at: no 10-hour day waiting for a look." : view === "questioned" ? "No questioned hours." : "No hours logged yet."}</Empty>
          </div>
        )}
        {data && data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Member</th>
                  <th className="th">Startup</th>
                  <th className="th">What</th>
                  <th className="th text-right">Hours</th>
                  <th className="th text-right">That day</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.map((x) => (
                  <tr key={x.id}>
                    <td className="td">
                      <Link href={`/members/${x.member.id}`} className="block font-semibold hover:underline">{x.member.name}</Link>
                      <span className="text-xs text-muted">{shortDate(x.date)}</span>
                    </td>
                    <td className="td">
                      <Link href={`/projects/${x.project.slug}`} className="hover:underline">{x.project.name}</Link>
                    </td>
                    <td className="td">
                      {x.note}
                      {x.adminNote && <span className="block text-xs text-muted">Admin: {x.adminNote}</span>}
                    </td>
                    <td className="td text-right font-mono">{x.hours}</td>
                    <td className={`td text-right font-mono ${x.flagged ? "font-semibold text-alert-ink" : "text-muted"}`}>{x.dayTotal} h</td>
                    <td className="td">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS[x.status][1]}`}>{STATUS[x.status][0]}</span>
                    </td>
                    <td className="td text-right">
                      <button onClick={() => setReviewing(x)} className="btn-line px-3 py-1 text-xs">Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <LoadMore {...loader} noun="entries" />
          </div>
        )}
      </section>

      {reviewing && (
        <HoursReviewModal
          entry={{ ...reviewing, memberName: reviewing.member.name, projectName: reviewing.project.name }}
          submit={(body) => api.reviewHours(reviewing.id, body)}
          onClose={() => setReviewing(null)}
          onDone={() => {
            setReviewing(null);
            void Promise.all([reload(), reloadCounts()]);
          }}
        />
      )}
    </div>
  );
}
