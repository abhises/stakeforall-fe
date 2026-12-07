"use client";

import { useCallback, useState } from "react";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import { Avatar, Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { usePaged } from "@/lib/hooks";

export default function Page() {
  return (
    <AdminOnly>
      <Applications />
    </AdminOnly>
  );
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Applications() {
  const { refresh } = useAuth();
  const { reload: reloadCounts } = useAdminCounts();
  // Waiting and handled applications page separately, newest first.
  const waiting = usePaged(useCallback((offset: number, limit: number) => api.applications("pending", offset, limit), []));
  const done = usePaged(useCallback((offset: number, limit: number) => api.applications("handled", offset, limit), []));
  const data = waiting.data;
  const error = waiting.error ?? done.error;
  const reload = () => Promise.all([waiting.reload(), done.reload()]);
  const [approved, setApproved] = useState<{ name: string; email: string; emailSent: boolean; setupUrl: string | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(
      () => Promise.all([reload(), refresh(), reloadCounts()]),
      (e: Error) => setActionError(e.message),
    );
  };

  const pending = waiting.data ?? [];
  const handled = done.data ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Admin area" title="Applications" />
      {approved && (
        <div className="mb-4 rounded-2xl bg-lime p-5">
          {approved.emailSent ? (
            <p className="font-semibold">
              {approved.name} is now a member. We emailed {approved.email} a link to set their password.
            </p>
          ) : (
            <>
              <p className="font-semibold">
                {approved.name} is now a member, but the welcome email couldn&apos;t be sent. Send them this link yourself (it works once, for 7 days):
              </p>
              <p className="mt-2 break-all font-mono text-xs">
                <span className="rounded bg-white px-1.5 py-0.5">{approved.setupUrl}</span>
              </p>
            </>
          )}
          <button onClick={() => setApproved(null)} className="mt-3 text-sm font-semibold underline">Done</button>
        </div>
      )}
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data && pending.length === 0 && <Empty>No applications waiting.</Empty>}
      <div className="space-y-3">
        {pending.map((a) => (
          <article key={a.id} className="card flex flex-wrap items-center gap-4 p-5">
            <Avatar initials={initialsOf(a.name)} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold">{a.name}</h2>
                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${a.kind === "startup" ? "bg-lime" : "bg-paper"}`}>
                  {a.kind === "member" ? "Member" : "Startup"}
                </span>
              </div>
              <p className="text-sm text-muted">
                {[a.skills.join(", "), a.hoursPerWeek, `applied ${shortDate(a.createdAt).toLowerCase()}`].filter(Boolean).join(" · ")}
              </p>
              {a.idea && <p className="mt-1 text-sm">&quot;{a.idea}&quot;</p>}
              {a.url && (
                <a href={a.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-block break-all text-sm font-medium underline underline-offset-4">
                  {a.url.replace(/^https?:\/\//, "")}
                </a>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => void act(() => api.declineApplication(a.id))} className="btn-line py-1.5">Decline</button>
              <button
                onClick={() =>
                  void act(async () => {
                    const r = await api.approveApplication(a.id);
                    setApproved({ name: a.name, email: r.email, emailSent: r.emailSent, setupUrl: r.setupUrl });
                  })
                }
                className="btn-lime py-1.5"
              >
                Approve
              </button>
            </div>
          </article>
        ))}
      </div>
      <LoadMore {...waiting.loader} noun="waiting applications" />
      {handled.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-semibold text-muted">Handled applications · {done.total}</summary>
          <ul className="mt-3 space-y-2">
            {handled.map((a) => (
              <li key={a.id} className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-sm ring-1 ring-line">
                <span>{a.name} <span className="text-muted">· {a.email}</span></span>
                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${a.status === "approved" ? "bg-lime" : "bg-alert text-alert-ink"}`}>
                  {a.status === "approved" ? "Approved" : "Declined"}
                </span>
              </li>
            ))}
          </ul>
          <LoadMore {...done.loader} noun="handled applications" />
        </details>
      )}
    </div>
  );
}
