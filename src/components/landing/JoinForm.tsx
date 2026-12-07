"use client";

import { useState, type FormEvent } from "react";
import { ErrorBox } from "@/components/ui";
import { api } from "@/lib/api";
import { ALL_SKILLS, MAIN_SKILLS } from "@/lib/format";

export function JoinForm() {
  const [kind, setKind] = useState<"member" | "startup">("member");
  const [skills, setSkills] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const toggle = (s: string) => setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const shown = more ? ALL_SKILLS : MAIN_SKILLS;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api.apply({
        kind,
        name: String(form.get("name")),
        email: String(form.get("email")),
        skills,
        idea: String(form.get("idea") ?? ""),
        url: kind === "startup" ? String(form.get("url") ?? "") : "",
      });
      setDone(String(form.get("name")).split(" ")[0] ?? "");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done !== null) {
    return (
      <div className="rounded-2xl bg-white p-6 text-ink sm:p-8">
        <p className="text-2xl font-bold">Thanks{done ? `, ${done}` : ""}.</p>
        <p className="mt-2 text-muted">
          We got your application. An admin will look at it and email you a login within a few days.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-5 text-ink sm:p-8">
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1" role="tablist">
        {(
          [
            ["member", "Join as a member"],
            ["startup", "Bring my startup"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className={`rounded-lg py-2 text-sm font-semibold ${kind === id ? "bg-white shadow-sm" : "text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="label">Name</span>
          <input name="name" required maxLength={80} autoComplete="name" className="input" placeholder="Your name" />
        </label>
        <label>
          <span className="label">Email</span>
          <input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="label">{kind === "member" ? "Your skills" : "Skills your startup needs"}</legend>
        <div className="flex flex-wrap gap-2">
          {shown.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={skills.includes(s)}
              onClick={() => toggle(s)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                skills.includes(s) ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"
              }`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            className="rounded-full px-3 py-1.5 text-sm font-medium text-muted underline-offset-4 hover:underline"
          >
            {more ? "Fewer skills" : "More skills"}
          </button>
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="label">
          {kind === "member" ? "Any comments (optional)" : "Your startup: what it does and where it's stuck"}
        </span>
        <textarea name="idea" rows={3} maxLength={2000} required={kind === "startup"} className="input" />
      </label>

      {kind === "startup" && (
        <label className="mt-5 block">
          <span className="label">Website or demo link (optional)</span>
          <input name="url" type="text" inputMode="url" maxLength={300} autoComplete="url" className="input" placeholder="yourstartup.com" />
        </label>
      )}

      {error && (
        <div className="mt-4">
          <ErrorBox error={error} />
        </div>
      )}
      <button disabled={busy} className="btn-dark mt-6 w-full py-3">
        {busy ? "Sending…" : "Join Stakeforall"}
      </button>
    </form>
  );
}
