"use client";

import { useState } from "react";
import { ErrorBox, Modal } from "@/components/ui";
import { fieldErrors } from "@/lib/api";
import { shortDate } from "@/lib/format";

/** The most hours anyone can log on one day (same rule as the API). */
export const MAX_HOURS_PER_DAY = 10;

export type HoursReviewBody = { action: "approve" | "question" | "reject"; hours?: number; note?: string };

/**
 * Review one logged-hours entry: approve (optionally changing the hours), ask a question or reject.
 * Used by admins on the admin Hours page and by project leads on the startup's Hours tab.
 */
export function HoursReviewModal({
  entry,
  submit,
  onClose,
  onDone,
}: {
  entry: { memberName: string; projectName: string; date: string; hours: number; note: string; dayTotal?: number };
  submit: (body: HoursReviewBody) => Promise<unknown>;
  onClose: () => void;
  onDone: () => void;
}) {
  const [hours, setHours] = useState(String(entry.hours));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const value = Number(hours);
  const validHours = Number.isFinite(value) && value > 0 && value <= MAX_HOURS_PER_DAY;
  const changed = validHours && value !== entry.hours;
  const first = entry.memberName.split(" ")[0];

  const send = (action: HoursReviewBody["action"]) => {
    setBusy(true);
    setError(null);
    setFields({});
    submit({ action, ...(changed && action !== "reject" ? { hours: value } : {}), note: note.trim() }).then(onDone, (e: Error) => {
      setBusy(false);
      setError(e.message);
      setFields(fieldErrors(e));
    });
  };

  return (
    <Modal open onClose={onClose} title={`${entry.memberName} · ${entry.hours} h on ${entry.projectName}`}>
      <p className="text-sm text-muted">
        {shortDate(entry.date)} · &quot;{entry.note}&quot;
        {entry.dayTotal !== undefined && <> · {entry.dayTotal} h logged that day in total.</>}
      </p>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="label">Hours</span>
          <input
            type="number"
            min={0.25}
            max={MAX_HOURS_PER_DAY}
            step={0.25}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            aria-invalid={!validHours || !!fields.hours}
            className="input mt-1 w-32"
          />
          <span className={`mt-1 block text-xs ${fields.hours || !validHours ? "text-alert-ink" : "text-muted"}`}>
            {fields.hours ?? `At most ${MAX_HOURS_PER_DAY} h a day.`}
          </span>
        </label>
        <label className="block">
          <span className="label">Note to {first}</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="e.g. 10 hours in one day? What did you work on?"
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
