"use client";

import { useState, type FormEvent } from "react";
import { ErrorBox } from "@/components/ui";
import { useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { ALL_SKILLS, MAIN_SKILLS } from "@/lib/format";

export function JoinForm() {
  const t = useT();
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
        contact_me_by_fax_only: String(form.get("contact_me_by_fax_only") ?? ""),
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
        <p className="text-2xl font-bold">{done ? t("Thanks, {name}.", { name: done }) : t("Thanks.")}</p>
        <p className="mt-2 text-muted">
          {t("We got your application. An admin will look at it and email you a login within a few days.")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-5 text-ink sm:p-8">
      {/* Trap for bots: hidden from people and screen readers, so only a bot fills it in. */}
      <input name="contact_me_by_fax_only" type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1" role="tablist">
        {(
          [
            ["member", t("Join as a member")],
            ["startup", t("Bring my startup")],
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label>
          <span className="label">{t("Name")}</span>
          <input name="name" required maxLength={80} autoComplete="name" className="input" placeholder={t("Your name")} />
        </label>
        <label>
          <span className="label">{t("Email")}</span>
          <input name="email" type="email" required autoComplete="email" className="input" placeholder={t("you@example.com")} />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="label">{kind === "member" ? t("Your skills") : t("Skills your startup needs")}</legend>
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
              {t(s)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            className="rounded-full px-3 py-1.5 text-sm font-medium text-muted underline-offset-4 hover:underline"
          >
            {more ? t("Fewer skills") : t("More skills")}
          </button>
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="label">
          {kind === "member" ? t("Any comments (optional)") : t("Your startup: what it does and where it's stuck")}
        </span>
        <textarea name="idea" rows={3} maxLength={2000} required={kind === "startup"} className="input" />
      </label>

      {kind === "startup" && (
        <label className="mt-5 block">
          <span className="label">{t("Website or demo link (optional)")}</span>
          <input name="url" type="text" inputMode="url" maxLength={300} autoComplete="url" className="input" placeholder={t("yourstartup.com")} />
        </label>
      )}

      {error && (
        <div className="mt-4">
          <ErrorBox error={error} />
        </div>
      )}
      <button disabled={busy} className="btn-dark mt-6 w-full py-3">
        {busy ? t("Sending…") : t("Join Stakeforall")}
      </button>
    </form>
  );
}
