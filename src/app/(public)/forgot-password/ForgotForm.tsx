"use client";

import { useState, type FormEvent } from "react";
import { ErrorBox } from "@/components/ui";
import { api } from "@/lib/api";

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    setBusy(true);
    setError(null);
    try {
      await api.forgotPassword(email);
      setSentTo(email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sentTo)
    return (
      <div className="mt-6 rounded-xl bg-lime/40 p-4 text-sm sm:mt-8">
        If <b>{sentTo}</b> belongs to a member, a link to choose a new password is on its way. It works for 2 hours. Check your spam folder if
        you don&apos;t see it in a few minutes.
      </div>
    );

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 sm:mt-8">
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
      </label>
      {error && <ErrorBox error={error} />}
      <button disabled={busy} className="btn-dark w-full py-3">
        {busy ? "Sending…" : "Send me a link"}
      </button>
    </form>
  );
}
