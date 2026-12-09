"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LOCALE_NAMES, LOCALES, siteUrl, type Locale } from "@/i18n/config";
import { fileTexts } from "@/i18n/dictionaries";
import catalog from "@/i18n/texts.json";
import { api } from "@/lib/api";

type Text = { key: string; en: string };
type Page = { id: string; label: string; path: string | null; texts: Text[] };
const PAGES = (catalog as { sections: Page[] }).sections;

/** Edits by locale and key, as the API stores them. */
type Edits = Record<string, Record<string, string>>;

export default function Page() {
  return (
    <AdminOnly>
      <SiteTexts />
    </AdminOnly>
  );
}

const norm = (s: string) => s.replace(/\r\n/g, "\n");

/** Every text of the public website in every language (as in the Finloa admin). */
function SiteTexts() {
  const [edits, setEdits] = useState<Edits | null>(null);
  /** Unsaved changes: "fi:key" → text */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [pageId, setPageId] = useState(PAGES[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "untranslated" | "edited">("all");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(
    () =>
      api.siteTexts().then(
        (r) => setEdits(r.data),
        (e: Error) => setMsg({ ok: false, text: e.message }),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const dirty = Object.keys(drafts).length;
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  /** The text from the code: English as written, other languages from the translation file ("" = not translated). */
  const fromCode = (t: Text, l: Locale) =>
    l === "en" ? t.en : (fileTexts[l][t.key] ?? "");
  /** What the site shows now (edit, else the text from the code). */
  const saved = useCallback(
    (t: Text, l: Locale) =>
      edits?.[l]?.[t.key] ?? (l === "en" ? t.en : (fileTexts[l][t.key] ?? "")),
    [edits],
  );
  const value = (t: Text, l: Locale) => drafts[`${l}:${t.key}`] ?? saved(t, l);
  const isEdited = (t: Text, l: Locale) => edits?.[l]?.[t.key] !== undefined;
  const missing = (t: Text) =>
    LOCALES.some((l) => l !== "en" && !value(t, l).trim());

  function change(t: Text, l: Locale, v: string) {
    setMsg(null);
    setDrafts((d) => {
      const next = { ...d };
      if (norm(v) === norm(saved(t, l))) delete next[`${l}:${t.key}`];
      else next[`${l}:${t.key}`] = v;
      return next;
    });
  }

  async function save() {
    const changes = Object.entries(drafts).map(([id, text]) => {
      const [locale, key] = id.split(":") as [Locale, string];
      const t = PAGES.flatMap((p) => p.texts).find((x) => x.key === key)!;
      // Back to the text from the code = no edit stored
      return {
        key,
        locale,
        text: norm(text) === norm(fromCode(t, locale)) ? null : text,
      };
    });
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.saveSiteTexts(changes);
      setEdits(r.data);
      setDrafts({});
      setMsg({
        ok: true,
        text: `Saved ${changes.length} change${changes.length === 1 ? "" : "s"}. The site shows them within a minute.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const search = q.trim().toLowerCase();
  const page = PAGES.find((p) => p.id === pageId) ?? PAGES[0]!;
  const rows = useMemo(() => {
    const pool = search
      ? PAGES.flatMap((p) => p.texts.map((t) => ({ ...t, page: p.label })))
      : page.texts.map((t) => ({ ...t, page: "" }));
    return pool.filter((t) => {
      if (
        search &&
        !LOCALES.some((l) => value(t, l).toLowerCase().includes(search))
      )
        return false;
      if (show === "untranslated") return missing(t);
      if (show === "edited") return LOCALES.some((l) => isEdited(t, l));
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- value/missing/isEdited read edits and drafts
  }, [search, page, show, edits, drafts]);

  if (!edits) return msg ? <ErrorBox error={msg.text} /> : <Loading />;
  const untranslated = (p: Page) => p.texts.filter(missing).length;

  return (
    <div className="mx-auto max-w-7xl">
      {/* The save button stays in view while scrolling through a long page of texts */}
      <div className="sticky top-0 z-20 -mx-1 bg-paper/95 px-1 pt-2 backdrop-blur">
        <PageHeader
          eyebrow="Admin area"
          title="Site texts"
          actions={
            <>
              {msg && (
                <span
                  className={`text-sm ${msg.ok ? "text-lime-deep" : "text-alert-ink"}`}
                >
                  {msg.text}
                </span>
              )}
              {dirty > 0 && (
                <button onClick={() => setDrafts({})} className="btn-line">
                  Discard
                </button>
              )}
              <button
                disabled={!dirty || busy}
                onClick={() => void save()}
                className="btn-dark"
              >
                {busy
                  ? "Saving…"
                  : dirty
                    ? `Save ${dirty} change${dirty === 1 ? "" : "s"}`
                    : "Saved"}
              </button>
            </>
          }
        />
      </div>
      <p className="-mt-3 mb-5 max-w-3xl text-sm text-muted">
        Every text of the public website, per language:{" "}
        {LOCALES.map(
          (l) => `${LOCALE_NAMES[l]} on ${siteUrl(l).replace("https://", "")}`,
        ).join(", ")}
        . Empty translations show the English text. Words in braces like{" "}
        {"{name}"} are filled in by the site: keep them.
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_1fr]">
        <nav
          className="self-start rounded-2xl bg-white p-2 ring-1 ring-line"
          aria-label="Pages"
        >
          {PAGES.map((p) => {
            const n = untranslated(p);
            return (
              <button
                key={p.id}
                onClick={() => {
                  setPageId(p.id);
                  setQ("");
                }}
                aria-current={p.id === page.id && !search ? "page" : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${p.id === page.id && !search ? "bg-ink text-white" : "hover:bg-paper"}`}
              >
                <span>{p.label}</span>
                <span className="font-mono text-[11px] opacity-60">
                  {n ? `${n} to do` : p.texts.length}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search all pages"
              aria-label="Search texts"
              className="input max-w-xs"
            />
            <select
              value={show}
              onChange={(e) => setShow(e.target.value as typeof show)}
              aria-label="Show"
              className="input w-auto"
            >
              <option value="all">All texts</option>
              <option value="untranslated">Not translated</option>
              <option value="edited">Edited here</option>
            </select>
            {!search && page.path && (
              <span className="text-sm text-muted">
                On{" "}
                {LOCALES.map((l, i) => (
                  <span key={l}>
                    {i > 0 && " · "}
                    <a
                      href={`/${l}${page.path === "/" ? "" : page.path}`}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-4"
                    >
                      {l.toUpperCase()} ↗
                    </a>
                  </span>
                ))}
              </span>
            )}
          </div>

          <div className="card divide-y divide-line">
            <div
              className={`hidden gap-3 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted md:grid`}
              style={{
                gridTemplateColumns: `repeat(${LOCALES.length}, minmax(0, 1fr))`,
              }}
            >
              {LOCALES.map((l) => (
                <span key={l}>{LOCALE_NAMES[l]}</span>
              ))}
            </div>
            {rows.map((t) => (
              <div key={t.key} className="px-4 py-3">
                {t.page && (
                  <p className="mb-1 font-mono text-[11px] uppercase tracking-wider text-muted">
                    {t.page}
                  </p>
                )}
                <div
                  className="grid grid-cols-1 gap-3 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
                  style={{ ["--cols" as string]: LOCALES.length }}
                >
                  {LOCALES.map((l) => {
                    const v = value(t, l);
                    const changed = drafts[`${l}:${t.key}`] !== undefined;
                    const edited = isEdited(t, l);
                    return (
                      <div key={l}>
                        <span className="mb-1 flex items-center gap-2 text-[11px] text-muted md:hidden">
                          {LOCALE_NAMES[l]}
                        </span>
                        <textarea
                          value={v}
                          placeholder={
                            l === "en"
                              ? ""
                              : `Not translated: shows “${value(t, "en")}”`
                          }
                          rows={Math.min(
                            8,
                            Math.max(
                              1,
                              Math.ceil(Math.max(v.length, t.en.length) / 60),
                            ),
                          )}
                          onChange={(e) => change(t, l, e.target.value)}
                          aria-label={`${LOCALE_NAMES[l]}: ${t.en.slice(0, 60)}`}
                          className={`input text-sm leading-snug ${changed ? "ring-2 ring-lime-deep" : !v.trim() ? "bg-alert/30" : ""}`}
                        />
                        {(edited || changed) && (
                          <span className="mt-1 flex gap-2 text-[11px] text-muted">
                            {edited && !changed && "Edited here ·"}
                            {norm(v) !== norm(fromCode(t, l)) && (
                              <button
                                onClick={() => change(t, l, fromCode(t, l))}
                                className="underline underline-offset-2"
                              >
                                {l === "en"
                                  ? "Back to the original"
                                  : "Back to the standard translation"}
                              </button>
                            )}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {rows.length === 0 && (
              <p className="px-4 py-10 text-center text-muted">
                No texts match.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
