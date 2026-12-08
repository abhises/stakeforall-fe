"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { usePaged } from "@/lib/hooks";
import type { Proof } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Proofs />
    </AdminOnly>
  );
}

const STATUS: Record<Proof["status"], [string, string]> = {
  waiting: ["Waiting for you", "bg-paper ring-1 ring-line"],
  confirmed: ["Milestone confirmed", "bg-lime-soft"],
  sent_back: ["Sent back", "bg-alert text-alert-ink"],
};

function Proofs() {
  const { data, error, reload, loader } = usePaged(api.proofs);
  const { reload: reloadCounts } = useAdminCounts();
  const [sendingBack, setSendingBack] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const decide = (id: string, decision: "confirm" | "send_back", text = "") => {
    setActionError(null);
    api.decideProof(id, decision, text).then(
      () => {
        setSendingBack(null);
        setNote("");
        return Promise.all([reload(), reloadCounts()]);
      },
      (e: Error) => setActionError(e.message),
    );
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Admin area" title="Milestone proofs" />
      <p className="-mt-3 mb-5 text-sm text-muted">
        Teams send proof when they think a milestone is hit. Confirming it moves the startup on and, the first time, unlocks its shared budget.
      </p>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty>No proofs yet.</Empty>}
      <div className="space-y-3">
        {data?.map((p) => (
          <article key={p.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold">
                    <Link href={`/projects/${p.project.slug}`} className="hover:underline">{p.project.name}</Link> · {p.milestone}
                  </h2>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[p.status][1]}`}>{STATUS[p.status][0]}</span>
                </div>
                <p className="text-xs text-muted">
                  {p.kind} · sent by {p.sentBy.name} · {shortDate(p.createdAt).toLowerCase()} · sprint {p.sprintNumber}
                </p>
                <p className="mt-1 text-sm">&quot;{p.note}&quot;</p>
                {p.adminNote && <p className="mt-1 text-xs text-muted">Admin note: {p.adminNote}</p>}
              </div>
              <div className="flex gap-2">
                {/^https?:\/\//i.test(p.url) && (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn-line py-1.5">View proof</a>
                )}
                {p.status === "waiting" && (
                  <>
                    <button onClick={() => setSendingBack(sendingBack === p.id ? null : p.id)} className="btn-line py-1.5">Send back</button>
                    <button onClick={() => decide(p.id, "confirm")} className="btn-lime py-1.5">Confirm milestone</button>
                  </>
                )}
              </div>
            </div>
            {sendingBack === p.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  decide(p.id, "send_back", note);
                }}
                className="mt-4 flex gap-2 border-t border-line pt-4"
              >
                <input value={note} onChange={(e) => setNote(e.target.value)} required maxLength={500} placeholder="What's missing?" className="input" />
                <button className="btn-dark">Send back</button>
              </form>
            )}
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="proofs" />
    </div>
  );
}
