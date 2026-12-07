"use client";

import Link from "next/link";
import { AdminOnly, useAdminCounts } from "@/components/admin/AdminShell";
import { useState, type FormEvent } from "react";
import { ErrorBox, Field, Loading, PageHeader } from "@/components/ui";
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

      <DiscordSettings />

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

/** The invite link members get from "Request access" on a startup page. */
function DiscordSettings() {
  const { data, reload } = useResource(api.adminSettings);
  if (!data) return null;
  return <DiscordForm key={data.discordInvite} value={data.discordInvite} onSaved={() => void reload()} />;
}

function DiscordForm({ value, onSaved }: { value: string; onSaved: () => void }) {
  const [invite, setInvite] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await api.saveAdminSettings({ discordInvite: invite });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mt-6 p-5">
      <h2 className="text-lg font-bold">Discord</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Members see this link when they click <strong>Request access</strong> on a startup page, so they can join the server first. Startup channels stay
        private: the lead or an admin adds each person after the request.
      </p>
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1">
          <Field label="Server invite link" error={error || undefined}>
            <input
              value={invite}
              onChange={(e) => {
                setInvite(e.target.value);
                setSaved(false);
              }}
              placeholder="https://discord.gg/AbC123"
              className="input"
            />
          </Field>
        </div>
        <button disabled={busy || invite === value} className="btn-dark">{busy ? "Saving…" : "Save"}</button>
        {saved && <span className="pb-2 text-sm text-lime-deep">Saved</span>}
      </form>
      <details className="mt-3 text-xs text-muted">
        <summary className="cursor-pointer">How to get a link that never expires</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>In Discord, open the server menu (the server name at the top left) → <strong>Invite People</strong>.</li>
          <li>Click <strong>Edit invite link</strong>, set <em>Expire after</em> to <strong>Never</strong> and <em>Max number of uses</em> to <strong>No limit</strong>.</li>
          <li>Generate a new link, copy it and paste it here.</li>
          <li>Tip: invite to a public channel such as #welcome-and-rules, not a startup channel.</li>
        </ol>
      </details>
    </section>
  );
}
