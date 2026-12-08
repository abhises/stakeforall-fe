"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { ErrorBox, Field } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { ALL_SKILLS } from "@/lib/format";

const MAX_LINKS = 5;
const MAX_SKILLS = 8;

/** The "Share something" window of the Learning center. */
export function ShareForm({ knownSkills, onCancel, onShared }: { knownSkills: string[]; onCancel: () => void; onShared: (id: string) => void }) {
  const me = useSession();
  const [links, setLinks] = useState<string[]>([""]);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillText, setSkillText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const suggestions = [...new Set([...knownSkills, ...ALL_SKILLS])].filter((s) => !skills.some((t) => t.toLowerCase() === s.toLowerCase()));

  function addSkill(raw: string) {
    const s = raw.trim().replace(/,$/, "").trim().slice(0, 40);
    if (!s || skills.length >= MAX_SKILLS || skills.some((t) => t.toLowerCase() === s.toLowerCase())) return setSkillText("");
    setSkills([...skills, s]);
    setSkillText("");
  }

  function onSkillKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(skillText);
    } else if (e.key === "Backspace" && !skillText && skills.length) {
      setSkills(skills.slice(0, -1));
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    // A skill still being typed counts too.
    const allSkills = skillText.trim() && skills.length < MAX_SKILLS ? [...skills, skillText.trim()] : skills;
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const { id } = await api.shareLearning({
        title: String(f.get("title")).trim(),
        project: String(f.get("project")) || undefined,
        description: String(f.get("description")).trim(),
        links: links.map((l) => l.trim()).filter(Boolean),
        skills: allSkills,
      });
      onShared(id);
    } catch (err) {
      setError((err as Error).message);
      setFields(fieldErrors(err));
      setBusy(false);
    }
  }

  const linkError = Object.entries(fields).find(([k]) => k.startsWith("links"))?.[1];

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title" error={fields.title}>
        <input name="title" required maxLength={120} placeholder="e.g. How I set up a landing page in 30 minutes" aria-invalid={!!fields.title} className="input" />
      </Field>
      <Field label="Project" error={fields.project}>
        <select name="project" className="input" defaultValue="">
          <option value="">Any project</option>
          {me.myProjects.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Short description" error={fields.description}>
        <textarea name="description" rows={3} maxLength={2000} placeholder="What did you learn, or what does the video show?" className="input" />
      </Field>

      <fieldset>
        <legend className="label">Links to a video or doc · up to {MAX_LINKS}</legend>
        <div className="space-y-2">
          {links.map((l, i) => (
            <div key={i} className="relative">
              <input
                type="url"
                value={l}
                maxLength={500}
                onChange={(e) => setLinks(links.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="https://… (YouTube, Loom, Google Doc, Notion…)"
                aria-label={`Link ${i + 1}`}
                aria-invalid={!!fields[`links.${i}`]}
                className="input pr-10"
              />
              {(links.length > 1 || l) && (
                <button
                  type="button"
                  onClick={() => setLinks(links.length > 1 ? links.filter((_, j) => j !== i) : [""])}
                  aria-label={`Remove link ${i + 1}`}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        {links.length < MAX_LINKS && (
          <button type="button" onClick={() => setLinks([...links, ""])} className="mt-2 text-xs font-semibold hover:underline">
            + Add another link ({links.length}/{MAX_LINKS})
          </button>
        )}
        {linkError && <p role="alert" className="mt-1 text-xs font-medium text-alert-ink">⚠ {linkError}</p>}
      </fieldset>

      <div>
        <label htmlFor="share-skill" className="label">
          Skills it captures
        </label>
        <div className="input flex flex-wrap items-center gap-1.5 py-2 focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/10">
          {skills.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-md bg-lime px-2 py-0.5 text-xs font-medium">
              {s}
              <button type="button" onClick={() => setSkills(skills.filter((t) => t !== s))} aria-label={`Remove ${s}`} className="hover:text-ink/60">
                ×
              </button>
            </span>
          ))}
          <input
            id="share-skill"
            list="share-skill-options"
            value={skillText}
            maxLength={40}
            disabled={skills.length >= MAX_SKILLS}
            onChange={(e) => (e.target.value.endsWith(",") ? addSkill(e.target.value) : setSkillText(e.target.value))}
            onKeyDown={onSkillKey}
            onBlur={() => skillText.trim() && addSkill(skillText)}
            placeholder={skills.length >= MAX_SKILLS ? "" : "Add a skill…"}
            className="min-w-24 flex-1 bg-transparent outline-none"
          />
          <datalist id="share-skill-options">
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <p className="mt-1 text-xs text-muted">People can find your post by these skills. Press Enter after each one.</p>
      </div>

      {error && <ErrorBox error={error} />}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-line">
          Cancel
        </button>
        <button disabled={busy} className="btn-dark">
          {busy ? "Sharing…" : "Share"}
        </button>
      </div>
    </form>
  );
}
