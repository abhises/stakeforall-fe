"use client";

import { useState, type FormEvent } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Field, Modal } from "@/components/ui";
import { api } from "@/lib/api";

/**
 * "Team chat happens in Discord #channel" with a Request Access button: the member gives their Discord username
 * (saved on their profile) and admins and the lead are notified to add them to the channel.
 */
export function ChannelAccess({
  slug,
  channel,
  requested,
  isLead,
  invite,
}: {
  slug: string;
  channel: string;
  requested: boolean;
  isLead: boolean;
  /** Invite to the Stakeforall Discord server, if an admin set one */
  invite: string;
}) {
  const me = useSession();
  const { refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(requested);
  const [username, setUsername] = useState(me.discordUsername ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.requestChannelAccess(slug, username.trim());
      setDone(true);
      setOpen(false);
      void refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span className="rounded-lg bg-white px-3 py-2 text-xs text-muted ring-1 ring-line">
        Team chat happens in Discord{" "}
        {invite && (done || isLead) ? (
          <a href={invite} target="_blank" rel="noopener noreferrer" className="font-mono font-semibold text-ink underline-offset-2 hover:underline" title="Open the Stakeforall Discord">
            {channel} ↗
          </a>
        ) : (
          <span className="font-mono font-semibold text-ink">{channel}</span>
        )}
      </span>
      {/* The lead set up the channel, so they don't need to ask. */}
      {!isLead &&
        (done ? (
          <button onClick={() => setOpen(true)} className="rounded-lg px-3 py-2 text-sm font-semibold text-lime-deep" title="Asked for access. Click to change your Discord username.">
            ✓ Access requested
          </button>
        ) : (
          <button onClick={() => setOpen(true)} className="btn-line">Request access</button>
        ))}
      <Modal open={open} onClose={() => setOpen(false)} title={`Join ${channel}`}>
        <form onSubmit={send} className="space-y-4">
          {invite ? (
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <Step n={1} />
                <div className="flex-1">
                  <p className="font-medium">Join the Stakeforall Discord server</p>
                  <p className="text-muted">Skip this if you&apos;re already in it.</p>
                  <a href={invite} target="_blank" rel="noopener noreferrer" className="btn-lime mt-2 inline-flex px-3 py-1.5 text-sm">
                    Join the server ↗
                  </a>
                </div>
              </li>
              <li className="flex gap-3">
                <Step n={2} />
                <p className="flex-1">
                  <span className="font-medium">Ask for {channel}.</span> <span className="text-muted">It&apos;s private: the lead or an admin adds you once they see your request.</span>
                </p>
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted">
              An admin or the team lead adds you to the channel on Discord. Tell them who you are there.
            </p>
          )}
          <Field label="Your Discord username" hint="Saved on your profile, so you only type it once." error={error || undefined}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              // The dialog focuses its first button when it opens; move to the field once it is shown.
              ref={(el) => {
                if (el) requestAnimationFrame(() => el.focus());
              }}
              maxLength={37}
              placeholder="e.g. anna_h"
              aria-invalid={!!error}
              className="input"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-line">Cancel</button>
            <button disabled={busy || !username.trim()} className="btn-dark">{busy ? "Sending…" : "Send request"}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function Step({ n }: { n: number }) {
  return <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink font-mono text-xs text-white">{n}</span>;
}
