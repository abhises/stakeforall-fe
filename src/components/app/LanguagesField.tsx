"use client";

import { useState } from "react";

export const LANGUAGE_LEVELS = [
  ["native", "Native"],
  ["fluent", "Fluent"],
  ["professional", "Professional"],
  ["conversational", "Conversational"],
  ["basic", "Basic"],
] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number][0];
export interface SpokenLanguage {
  name: string;
  level: LanguageLevel;
}

const LEVEL_LABEL: Record<string, string> = Object.fromEntries(LANGUAGE_LEVELS);
/** "Dutch · Native", for a member's languages with their levels. */
export const languageLabel = (name: string, levels: Record<string, string> | undefined) =>
  levels?.[name] ? `${name} (${LEVEL_LABEL[levels[name]] ?? levels[name]})` : name;

/** The "Add a language" dropdown; a missing one can be typed after choosing "Other…". */
export const LANGUAGES = [
  "Afrikaans", "Albanian", "Amharic", "Arabic", "Armenian", "Azerbaijani", "Basque", "Belarusian", "Bengali", "Bosnian",
  "Bulgarian", "Burmese", "Cantonese", "Catalan", "Croatian", "Czech", "Danish", "Dari", "Dutch", "English", "Estonian",
  "Faroese", "Filipino", "Finnish", "French", "Galician", "Georgian", "German", "Greek", "Gujarati", "Hausa", "Hebrew",
  "Hindi", "Hungarian", "Icelandic", "Igbo", "Indonesian", "Irish", "Italian", "Japanese", "Kannada", "Kazakh", "Khmer",
  "Korean", "Kurdish", "Kyrgyz", "Lao", "Latvian", "Lithuanian", "Luxembourgish", "Macedonian", "Malay", "Malayalam",
  "Maltese", "Mandarin Chinese", "Marathi", "Mongolian", "Nepali", "Northern Sami", "Norwegian", "Pashto", "Persian",
  "Polish", "Portuguese", "Punjabi", "Romanian", "Russian", "Serbian", "Sinhala", "Slovak", "Slovenian", "Somali",
  "Spanish", "Swahili", "Swedish", "Tagalog", "Tajik", "Tamil", "Telugu", "Thai", "Tigrinya", "Turkish", "Turkmen",
  "Ukrainian", "Urdu", "Uzbek", "Vietnamese", "Welsh", "Yoruba", "Zulu",
];
const OTHER = "__other";

const MAX = 8;

/** The member's languages, each with a level, as a list with an "Add a language" row. */
export function LanguagesField({ value, onChange, suggestions = [] }: { value: SpokenLanguage[]; onChange: (v: SpokenLanguage[]) => void; suggestions?: string[] }) {
  const [choice, setChoice] = useState("");
  const [other, setOther] = useState("");
  const [level, setLevel] = useState<LanguageLevel>("professional");
  const taken = (l: string) => value.some((v) => v.name.toLowerCase() === l.toLowerCase());
  const options = [...new Set([...LANGUAGES, ...suggestions])].filter((l) => !taken(l)).sort((a, b) => a.localeCompare(b));
  const name = choice === OTHER ? other : choice;

  const add = () => {
    const n = name.trim().replace(/\s+/g, " ");
    if (!n) return;
    const cased = n.charAt(0).toUpperCase() + n.slice(1);
    const rest = value.filter((v) => v.name.toLowerCase() !== cased.toLowerCase());
    if (rest.length >= MAX) return;
    onChange([...rest, { name: cased, level }]);
    setChoice("");
    setOther("");
    setLevel("professional");
  };
  const setLevelOf = (i: number, l: LanguageLevel) => onChange(value.map((v, j) => (j === i ? { ...v, level: l } : v)));

  return (
    <fieldset>
      <legend className="label">Languages</legend>
      <ul className="space-y-2">
        {value.map((v, i) => (
          <li key={v.name} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 ring-1 ring-line">
            <span className="min-w-0 flex-1 truncate font-semibold">{v.name}</span>
            <select
              value={v.level}
              onChange={(e) => setLevelOf(i, e.target.value as LanguageLevel)}
              aria-label={`How well you speak ${v.name}`}
              className="rounded-full bg-lime-soft/70 px-3 py-1 text-sm font-medium"
            >
              {LANGUAGE_LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${v.name}`} className="rounded-lg px-2 py-1 text-muted hover:bg-paper hover:text-ink">
              ×
            </button>
          </li>
        ))}
      </ul>
      {value.length < MAX ? (
        <div className={`flex flex-wrap gap-2 sm:flex-nowrap ${value.length ? "mt-2" : ""}`}>
          <select value={choice} onChange={(e) => setChoice(e.target.value)} aria-label="Add a language" className="input min-w-0 flex-1">
            <option value="">Add a language…</option>
            {options.map((l) => <option key={l} value={l}>{l}</option>)}
            <option value={OTHER}>Other…</option>
          </select>
          {choice === OTHER && (
            <input
              value={other}
              autoFocus
              maxLength={40}
              placeholder="Which language?"
              aria-label="Language name"
              onChange={(e) => setOther(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              className="input min-w-0 flex-1"
            />
          )}
          <select value={level} onChange={(e) => setLevel(e.target.value as LanguageLevel)} aria-label="Level" className="input w-auto flex-1 sm:w-44 sm:flex-none">
            {LANGUAGE_LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button type="button" onClick={add} disabled={!name.trim()} className="btn-dark px-5">Add</button>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted">You can list up to {MAX} languages.</p>
      )}
      <p className="mt-1.5 text-xs text-muted">Pick how well you speak each language. Shown in the member directory.</p>
    </fieldset>
  );
}
