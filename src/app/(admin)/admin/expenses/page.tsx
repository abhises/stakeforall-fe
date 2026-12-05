"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { eur, shortDate } from "@/lib/format";
import { usePaged } from "@/lib/hooks";

export default function Page() {
  return (
    <AdminOnly>
      <Expenses />
    </AdminOnly>
  );
}

const STATUS = {
  waiting: ["Waiting", "bg-paper text-muted"],
  approved: ["Approved", "bg-ink text-white"],
  paid: ["Paid", "bg-lime"],
  rejected: ["Rejected", "bg-alert text-alert-ink"],
} as const;

function Expenses() {
  const { data, error, reload, loader } = usePaged(api.adminExpenses);
  const { reload: reloadCounts } = useAdminCounts();
  const [actionError, setActionError] = useState<string | null>(null);
  const decide = (slug: string, id: string, status: "approved" | "paid" | "rejected") => {
    setActionError(null);
    api.decideExpense(slug, id, status).then(
      () => Promise.all([reload(), reloadCounts()]),
      (e: Error) => setActionError(e.message),
    );
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Expense claims" />
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      <section className="card overflow-hidden">
        <p className="px-5 pt-5 pb-3 text-sm text-muted">
          Claims are paid from each startup&apos;s shared budget. Project leads approve their own team&apos;s claims; admins see them all.
        </p>
        {error && <div className="p-5"><ErrorBox error={error} /></div>}
        {!data && !error && <Loading />}
        {data?.length === 0 && <div className="p-5"><Empty>No claims yet.</Empty></div>}
        {data && data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Member</th>
                  <th className="th">Startup</th>
                  <th className="th">What</th>
                  <th className="th text-right">Amount</th>
                  <th className="th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.map((x) => (
                  <tr key={x.id}>
                    <td className="td">
                      <span className="block font-semibold">{x.member.name}</span>
                      <span className="text-xs text-muted">{shortDate(x.date).toLowerCase()}</span>
                    </td>
                    <td className="td">
                      <Link href={`/projects/${x.project.slug}`} className="hover:underline">{x.project.name}</Link>
                      <span className="block text-xs text-muted">{eur(x.project.budgetCents / 100)} budget left</span>
                    </td>
                    <td className="td">
                      {x.title}
                      <span className="block text-xs text-muted">{x.receiptName}</span>
                    </td>
                    <td className="td text-right font-mono">{eur(x.amount)}</td>
                    <td className="td text-right whitespace-nowrap">
                      {x.status === "waiting" ? (
                        <>
                          <button onClick={() => decide(x.project.slug, x.id, "rejected")} className="btn-line px-3 py-1 text-xs">Reject</button>
                          <button onClick={() => decide(x.project.slug, x.id, "approved")} className="btn-lime ml-1.5 px-3 py-1 text-xs">Approve</button>
                        </>
                      ) : x.status === "approved" ? (
                        <button onClick={() => decide(x.project.slug, x.id, "paid")} className="btn-dark px-3 py-1 text-xs">Mark paid</button>
                      ) : (
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[x.status][1]}`}>{STATUS[x.status][0]}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <LoadMore {...loader} noun="claims" />
          </div>
        )}
      </section>
    </div>
  );
}
