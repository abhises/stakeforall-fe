"use client";

import type { BlogImage } from "@/lib/types";
import { ImageField } from "./MediaPicker";
import { useMemo, useState } from "react";
import { fillLabel, newSection, newSectionId, SECTION_BY_TYPE, SECTION_DEFS, type FieldDef, type SectionDef } from "@/components/sections/defs";
import { Modal } from "@/components/ui";
import type { Section } from "@/lib/types";

type Data = Record<string, unknown>;

/** Sections of a post: the list on the left, the selected section's form on the right (as in the HouseholdMe admin). */
export function SectionsEditor({
  sections,
  onChange,
  selected,
  onSelect,
  fallback,
}: {
  sections: Section[];
  onChange: (s: Section[]) => void;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** The English section with the same id, shown as a hint while translating */
  fallback?: (id: string) => Section | undefined;
}) {
  const [adding, setAdding] = useState(false);
  const sel = sections.find((s) => s.id === selected) ?? null;
  const selDef = sel ? SECTION_BY_TYPE[sel.type] : undefined;

  const update = (id: string, patch: Partial<Section>) => onChange(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  };
  const add = (def: SectionDef) => {
    const item = newSection(def.type);
    const at = sel ? sections.findIndex((s) => s.id === sel.id) + 1 : sections.length;
    onChange([...sections.slice(0, at), item, ...sections.slice(at)]);
    onSelect(item.id);
    setAdding(false);
  };
  const label = (s: Section) => {
    const def = SECTION_BY_TYPE[s.type];
    const d = s.data ?? {};
    const sub = (typeof d.heading === "string" && d.heading) || (typeof d.quote === "string" && d.quote) || (typeof d.caption === "string" && d.caption) || "";
    return { name: def?.name ?? `Unknown section “${s.type}”`, sub };
  };

  return (
    <div className="grid grid-cols-1 min-h-[480px] overflow-hidden rounded-2xl bg-white ring-1 ring-line md:grid-cols-[200px_1fr]">
      <div className="flex flex-col border-b border-line bg-paper/50 md:border-r md:border-b-0">
        <p className="px-3 pt-3 pb-2 font-mono text-[11px] uppercase tracking-widest text-muted">Sections</p>
        {sections.length === 0 && <p className="px-3 pb-3 text-xs text-muted">No sections yet. Add the first one below.</p>}
        <ol>
          {sections.map((s, i) => {
            const l = label(s);
            const on = s.id === selected;
            return (
              <li key={s.id} className={`flex items-stretch border-t border-line ${on ? "bg-white" : ""} ${s.hidden ? "opacity-50" : ""}`}>
                <button
                  type="button"
                  onClick={() => onSelect(on ? null : s.id)}
                  aria-pressed={on}
                  className={`min-w-0 flex-1 px-3 py-2 text-left ${on ? "shadow-[inset_3px_0_0_var(--color-ink)]" : "hover:bg-white"}`}
                >
                  <span className="block text-sm font-semibold">{l.name}</span>
                  {l.sub && <span className="block truncate text-xs text-muted">{l.sub}</span>}
                  {s.hidden && <span className="text-[11px] text-muted">Hidden</span>}
                </button>
                <span className="flex flex-col justify-center pr-1 text-xs">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${l.name} up`} className="px-1.5 text-muted hover:text-ink disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} aria-label={`Move ${l.name} down`} className="px-1.5 text-muted hover:text-ink disabled:opacity-30">↓</button>
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={() => setAdding(true)} className="m-3 rounded-xl border border-dashed border-ink/40 py-2 text-sm font-semibold hover:bg-white">
          + Add section
        </button>
      </div>

      <div className="min-w-0 p-4 sm:p-5">
        {!sel ? (
          <p className="text-sm text-muted">Select a section on the left to edit it, or add a new one.</p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <strong>{selDef?.name ?? sel.type}</strong>
              <span className="flex gap-1.5">
                <button type="button" onClick={() => update(sel.id, { hidden: !sel.hidden })} className="btn-line px-2.5 py-1 text-xs">{sel.hidden ? "Show" : "Hide"}</button>
                <button
                  type="button"
                  onClick={() => {
                    const at = sections.findIndex((s) => s.id === sel.id);
                    const copy = { ...structuredClone(sel), id: newSectionId() };
                    onChange([...sections.slice(0, at + 1), copy, ...sections.slice(at + 1)]);
                    onSelect(copy.id);
                  }}
                  className="btn-line px-2.5 py-1 text-xs"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(sections.filter((s) => s.id !== sel.id));
                    onSelect(null);
                  }}
                  className="btn-line px-2.5 py-1 text-xs text-alert-ink"
                >
                  Remove
                </button>
              </span>
            </div>
            {selDef && <p className="mb-4 text-xs text-muted">{selDef.description}</p>}
            {selDef ? (
              <FieldsForm fields={selDef.fields} value={sel.data ?? {}} hint={fallback?.(sel.id)?.data} onChange={(data) => update(sel.id, { data })} />
            ) : (
              <p className="text-sm text-alert-ink">This section type doesn&apos;t exist any more. Remove the section.</p>
            )}
          </>
        )}
      </div>

      <AddSection open={adding} onPick={add} onClose={() => setAdding(false)} />
    </div>
  );
}

function AddSection({ open, onPick, onClose }: { open: boolean; onPick: (d: SectionDef) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => SECTION_DEFS.filter((d) => `${d.name} ${d.description}`.toLowerCase().includes(q.toLowerCase())), [q]);
  return (
    <Modal open={open} onClose={onClose} title="Add a section">
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && list[0]) onPick(list[0]);
        }}
        placeholder="Search sections"
        className="input"
      />
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((d) => (
          <button key={d.type} type="button" onClick={() => onPick(d)} className="rounded-xl p-3 text-left ring-1 ring-line hover:bg-paper">
            <strong className="block">{d.name}</strong>
            <span className="text-xs text-muted">{d.description}</span>
          </button>
        ))}
        {list.length === 0 && <p className="text-sm text-muted">No sections match.</p>}
      </div>
    </Modal>
  );
}

/** A form from a section's field list. `hint` (the English values) shows as placeholders while translating. */
export function FieldsForm({ fields, value, hint, onChange }: { fields: FieldDef[]; value: Data; hint?: Data; onChange: (v: Data) => void }) {
  return (
    <div className="space-y-4">
      {fields.map((f) => (
        <FieldInput
          key={f.key}
          field={f}
          value={value[f.key]}
          hint={hint?.[f.key]}
          onChange={(v) => onChange({ ...value, [f.key]: v })}
          // A picture from the library brings its description along when the section has none yet.
          onPickImage={(img) => onChange({ ...value, [f.key]: img.url, ...(img.alt && !asText(value.alt) ? { alt: img.alt } : {}) })}
        />
      ))}
    </div>
  );
}

const asText = (v: unknown) => (typeof v === "string" ? v : "");

function FieldInput({
  field: f,
  value,
  hint,
  onChange,
  onPickImage,
}: {
  field: FieldDef;
  value: unknown;
  hint?: unknown;
  onChange: (v: unknown) => void;
  onPickImage?: (img: BlogImage) => void;
}) {
  const str = asText(value);
  const placeholder = asText(hint) || f.placeholder;
  const help = f.help ? <span className="mt-1 block text-xs text-muted">{f.help}</span> : null;
  switch (f.type) {
    case "toggle":
      return (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-ink" />
          {f.label}
        </label>
      );
    case "select":
      return (
        <label className="block">
          <span className="label">{f.label}</span>
          <select value={str || f.options?.[0]?.[0]} onChange={(e) => onChange(e.target.value)} className="input">
            {f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {help}
        </label>
      );
    case "textarea":
      return (
        <label className="block">
          <span className="label">{f.label}</span>
          <textarea value={str} placeholder={placeholder} rows={Math.min(18, Math.max(4, str.split("\n").length + 1))} onChange={(e) => onChange(e.target.value)} className="input leading-relaxed" />
          {help}
        </label>
      );
    case "image":
      return (
        <ImageField label={f.label} value={str} placeholder={asText(hint) || undefined} help={f.help} onChange={onChange} onPick={onPickImage} />
      );
    case "list":
      return (
        <div>
          <span className="label">{f.label}</span>
          {help}
          <ListInput field={f} value={Array.isArray(value) ? (value as Data[]) : []} hint={Array.isArray(hint) ? (hint as Data[]) : []} onChange={onChange} />
        </div>
      );
    default:
      return (
        <label className="block">
          <span className="label">{f.label}</span>
          <input type="text" value={str} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="input" />
          {help}
        </label>
      );
  }
}

function ListInput({ field, value, hint, onChange }: { field: FieldDef; value: Data[]; hint: Data[]; onChange: (v: Data[]) => void }) {
  const [open, setOpen] = useState<number | null>(value.length ? 0 : null);
  const sub = field.fields ?? [];
  const singular = field.label.replace(/s$/, "").toLowerCase();
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
    setOpen(j);
  };
  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="rounded-xl ring-1 ring-line">
          <div className="flex items-center gap-1 px-3 py-2">
            <button type="button" onClick={() => setOpen(open === i ? null : i)} className="min-w-0 flex-1 truncate text-left text-sm font-medium">
              {fillLabel(field.itemLabel, item) || fillLabel(field.itemLabel, hint[i] ?? {}) || `${field.label.replace(/s$/, "")} ${i + 1}`}
            </button>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="px-1.5 text-xs text-muted disabled:opacity-30">↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down" className="px-1.5 text-xs text-muted disabled:opacity-30">↓</button>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove" className="px-1.5 text-xs text-alert-ink">✕</button>
          </div>
          {open === i && (
            <div className="border-t border-line p-3">
              <FieldsForm fields={sub} value={item} hint={hint[i]} onChange={(v) => onChange(value.map((x, j) => (j === i ? (v as Record<string, string>) : x)))} />
            </div>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          onChange([...value, Object.fromEntries(sub.map((s) => [s.key, ""]))]);
          setOpen(value.length);
        }}
        className="text-sm font-semibold underline underline-offset-4"
      >
        + Add {singular}
      </button>
    </div>
  );
}
