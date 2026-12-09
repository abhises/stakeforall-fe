"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useSession } from "@/components/AuthProvider";
import { ErrorBox, Field } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import type { PitchInput } from "@/lib/types";

const SUMMARY_WORDS = 150;
const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;

type TextKey = Exclude<keyof PitchInput, "showOnWebsite">;

const KEYS: TextKey[] = [
  "title", "summary", "problem", "whyNow", "prototypeUrl", "competitors", "strengths", "weaknesses", "opportunities", "threats", "extra",
];

/**
 * The "New pitch" window: every field is optional. Also used for an existing startup brought to the board
 * (`startup`, different wording) and, with `pitch`, for the pitcher editing their pitch later.
 */
export function PitchForm({
  startup,
  pitch,
  onCancel,
  onSaved,
}: {
  startup?: boolean;
  /** Edit this pitch instead of posting a new one. */
  pitch?: PitchInput & { id: string };
  onCancel?: () => void;
  onSaved?: () => void;
}) {
  const me = useSession();
  const router = useRouter();
  const [summary, setSummary] = useState(pitch?.summary ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const words = countWords(summary);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = {
      ...(Object.fromEntries(KEYS.map((k) => [k, String(f.get(k) ?? "").trim()])) as Record<TextKey, string>),
      showOnWebsite: f.get("showOnWebsite") === "on",
    };
    setBusy(true);
    setError(null);
    setFields({});
    try {
      if (pitch) {
        await api.updatePitch(pitch.id, data);
        setBusy(false);
        onSaved?.();
      } else {
        const { id } = await api.createPitch(data);
        router.push(`/pitches/${id}`);
      }
    } catch (err) {
      setError((err as Error).message);
      setFields(fieldErrors(err));
      setBusy(false);
    }
  }

  if (me.role === "observer") return <p className="text-sm text-muted">Observers can follow pitches but can&apos;t pitch.</p>;

  const area = (name: TextKey, placeholder: string, rows = 3) => (
    <textarea
      name={name}
      rows={rows}
      maxLength={3000}
      defaultValue={pitch?.[name]}
      placeholder={placeholder}
      aria-invalid={!!fields[name]}
      className="input"
    />
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="-mt-3 text-sm text-muted">
        Every field is optional. Fill in what you know now. You can edit your pitch any time after you post it.
      </p>

      <Section title={startup ? "The startup" : "The idea"}>
        <Field label={startup ? "Startup name / summary" : "Pitch title / summary"} error={fields.title}>
          <input
            name="title"
            maxLength={80}
            defaultValue={pitch?.title}
            placeholder={startup ? "e.g. Folio, receipt bookkeeping for freelancers" : "e.g. Folio: AI-powered receipt bookkeeping"}
            aria-invalid={!!fields.title}
            className="input"
          />
        </Field>
        <Field
          label={startup ? "The startup in a couple of sentences" : "The pitch in a couple of sentences"}
          error={fields.summary}
          hint={
            <span className="flex justify-between gap-3">
              <span>Keep it short: people skim the board.</span>
              <span className={`font-mono ${words > SUMMARY_WORDS ? "font-semibold text-alert-ink" : ""}`}>
                {words} / {SUMMARY_WORDS} words
              </span>
            </span>
          }
        >
          <textarea
            name="summary"
            rows={3}
            maxLength={1500}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={startup ? "What it does today, who uses it and what it needs." : "What it is, who it's for and why it would work."}
            aria-invalid={!!fields.summary || words > SUMMARY_WORDS}
            className="input"
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Problem" error={fields.problem}>{area("problem", "The pain point, in one or two sentences.")}</Field>
          <Field label="Why now" error={fields.whyNow}>{area("whyNow", "What has changed that makes this possible today?")}</Field>
        </div>
        <Field label="Prototype" error={fields.prototypeUrl}>
          <input
            name="prototypeUrl"
            type="url"
            maxLength={500}
            defaultValue={pitch?.prototypeUrl}
            placeholder="https://… (Figma, Loom, Google Doc, live site)"
            aria-invalid={!!fields.prototypeUrl}
            className="input"
          />
        </Field>
      </Section>

      <Section title="The market">
        <Field label="Competitors / alternatives" error={fields.competitors}>
          {area("competitors", "What do people use today: other products, spreadsheets, an agency, nothing?", 2)}
        </Field>
      </Section>

      <Section title="SWOT">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Strengths" error={fields.strengths}>{area("strengths", "What gives this idea an edge?")}</Field>
          <Field label="Weaknesses" error={fields.weaknesses}>{area("weaknesses", "What's missing or hard?")}</Field>
          <Field label="Opportunities" error={fields.opportunities}>{area("opportunities", "Trends or openings you could use.")}</Field>
          <Field label="Threats" error={fields.threats}>{area("threats", "What could stop it?")}</Field>
        </div>
      </Section>

      <Section title="Anything else">
        <Field label="Extra comments" error={fields.extra}>{area("extra", "Anything else people should know.", 2)}</Field>
      </Section>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-paper p-4">
        <input
          type="checkbox"
          name="showOnWebsite"
          defaultChecked={pitch?.showOnWebsite ?? false}
          className="mt-0.5 size-4 shrink-0 accent-ink"
        />
        <span>
          <span className="block text-sm font-semibold">Share pitch on front page</span>
          <span className="block text-xs text-muted">
            Shows it under Concepts on the public Our projects page, where anyone can read it. Untick to take it off again.
          </span>
        </span>
      </label>

      {error && <ErrorBox error={error} />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-muted">Only you (and admins) can edit this pitch after it&apos;s posted.</p>
        <div className="flex gap-2">
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-line">
              Cancel
            </button>
          )}
          <button disabled={busy || words > SUMMARY_WORDS} className="btn-dark">
            {busy ? "Saving…" : pitch ? "Save changes" : startup ? "Put it on the board" : "Post pitch"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 border-t border-line pt-4">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime-deep">
        {title}
      </p>
      {children}
    </fieldset>
  );
}
