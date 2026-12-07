"use client";

import { useState, type FormEvent } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Field, Modal } from "@/components/ui";
import { api } from "@/lib/api";

/**
 * "Team chat happens in Discord #channel" with a Request Access button: the member gives their Discord username
 * (saved on their profile) and admins and the lead are notified to add them to the channel.
 */
export function ChannelAccess({ slug, channel, requested, isLead }: { slug: string; channel: string; requested: boolean; isLead: boolean }) {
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
        Team chat happens in Discord <span className="font-mono font-semibold text-ink">{channel}</span>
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
          <p className="text-sm text-muted">
            An admin or the team lead adds you to the channel on Discord. Tell them who you are there.
          </p>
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
