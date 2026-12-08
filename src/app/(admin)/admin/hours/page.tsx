"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { Empty, ErrorBox, Loading, Modal, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api, fieldErrors } from "@/lib/api";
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
            1 approved hour is 1 point. No one can log more than 24 h on one day, and any day over 12 h shows up under
            Needs a look. You can change the hours, ask the member about them (no points until you decide) or reject them.
            The member is told every time.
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
            <Empty>{view === "flagged" ? "Nothing suspicious: no day over 12 hours waiting for a look." : view === "questioned" ? "No questioned hours." : "No hours logged yet."}</Empty>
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
        <ReviewModal
          entry={reviewing}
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

function ReviewModal({ entry, onClose, onDone }: { entry: AdminHours; onClose: () => void; onDone: () => void }) {
  const [hours, setHours] = useState(String(entry.hours));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const value = Number(hours);
  const validHours = Number.isFinite(value) && value > 0 && value <= 24;
  const changed = validHours && value !== entry.hours;

  const send = (action: "approve" | "question" | "reject") => {
    setBusy(true);
    setError(null);
    setFields({});
    api.reviewHours(entry.id, { action, ...(changed && action !== "reject" ? { hours: value } : {}), note: note.trim() }).then(onDone, (e: Error) => {
      setBusy(false);
      setError(e.message);
      setFields(fieldErrors(e));
    });
  };

  return (
    <Modal open onClose={onClose} title={`${entry.member.name} · ${entry.hours} h on ${entry.project.name}`}>
      <p className="text-sm text-muted">
        {shortDate(entry.date)} · &quot;{entry.note}&quot; · {entry.dayTotal} h logged that day in total.
      </p>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="label">Hours</span>
          <input
            type="number"
            min={0.25}
            max={24}
            step={0.25}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            aria-invalid={!validHours || !!fields.hours}
            className="input mt-1 w-32"
          />
          {fields.hours && <span className="mt-1 block text-xs text-alert-ink">{fields.hours}</span>}
        </label>
        <label className="block">
          <span className="label">Note to {entry.member.name.split(" ")[0]}</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="e.g. 20 hours in one day? What did you work on?"
            aria-invalid={!!fields.note}
            className="input mt-1"
          />
          <span className="mt-1 block text-xs text-muted">Needed to question or reject. Sent as a notification and shown in their wallet.</span>
        </label>
      </div>
      {error && <div className="mt-3"><ErrorBox error={error} /></div>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button disabled={busy || !note.trim()} onClick={() => send("reject")} className="btn-line text-alert-ink">Reject</button>
        <button disabled={busy || !note.trim()} onClick={() => send("question")} className="btn-line">Ask a question</button>
        <button disabled={busy || !validHours} onClick={() => send("approve")} className="btn-dark">
          {changed ? `Change to ${value} h and approve` : "Approve"}
        </button>
      </div>
    </Modal>
  );
}
