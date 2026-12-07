"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { ErrorBox, Field } from "@/components/ui";
import { api } from "@/lib/api";
import { ALL_SKILLS, MAIN_SKILLS } from "@/lib/format";

/** New pitch, or an existing startup brought to the board (same flow, different wording). */
export function PitchForm({ startup }: { startup?: boolean }) {
  const me = useSession();
  const router = useRouter();
  const [needs, setNeeds] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (s: string) => setNeeds((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { id } = await api.createPitch({
        title: String(f.get("title")),
        summary: String(f.get("summary")),
        body: String(f.get("body")),
        needs,
        mySkill: String(f.get("mySkill")),
      });
      router.push(`/pitches/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (me.role === "observer") return <p className="text-sm text-muted">Observers can follow pitches but can&apos;t pitch.</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={startup ? "Startup name" : "Name"}>
        <input name="title" required maxLength={80} className="input" />
      </Field>
      <Field label="One-line summary">
        <input name="summary" required maxLength={200} className="input" placeholder={startup ? "What it does today" : "Who it's for and what it does"} />
      </Field>
      <Field label={startup ? "Where it is now and what it needs" : "The full pitch"} hint="Customers, why now, and a first milestone you could hit in 6 months.">
        <textarea name="body" rows={5} maxLength={5000} className="input" />
      </Field>
      <fieldset>
        <legend className="label">Skills it needs</legend>
        <div className="flex flex-wrap gap-1.5">
          {(more ? ALL_SKILLS : MAIN_SKILLS).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={needs.includes(s)}
              onClick={() => toggle(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${needs.includes(s) ? "bg-ink text-white ring-ink" : "ring-line hover:bg-paper"}`}
            >
              {s}
            </button>
          ))}
          <button type="button" onClick={() => setMore((m) => !m)} className="px-2 text-xs text-muted underline-offset-4 hover:underline">
            {more ? "Fewer" : "More skills"}
          </button>
        </div>
      </fieldset>
      <Field label="The skill you bring" hint="You count as the first interested person.">
        <select name="mySkill" className="input">
          {me.skills.map((s) => <option key={s.skill}>{s.skill}</option>)}
        </select>
      </Field>
      {error && <ErrorBox error={error} />}
      <button disabled={busy || needs.length === 0} className="btn-dark w-full">
        {busy ? "Posting…" : startup ? "Put it on the board" : "Post pitch"}
      </button>
    </form>
  );
}
