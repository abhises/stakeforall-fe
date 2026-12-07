"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PostArticle } from "@/app/[lang]/blog/[slug]/PostView";
import { COVER_BG } from "@/components/public/blog";
import { starterSections } from "@/components/sections/defs";
import { ErrorBox, Loading } from "@/components/ui";
import { LocaleProvider } from "@/i18n/client";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { fileTexts } from "@/i18n/dictionaries";
import { api } from "@/lib/api";
import type { AdminBlogMeta, BlogPostFull, BlogPostInput, BlogTranslation, Section } from "@/lib/types";
import { SectionsEditor } from "./SectionsEditor";

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const BLANK: BlogPostInput = {
  title: "",
  slug: "",
  excerpt: "",
  sections: [],
  seoTitle: "",
  seoDescription: "",
  translations: {},
  category: "Sprints",
  cover: "",
  color: "lime",
  featured: false,
  published: false,
  authorId: null,
};
const EMPTY_TR: BlogTranslation = { title: "", excerpt: "", sections: [], seoTitle: "", seoDescription: "" };

/** Words in the visible sections, for the "min read" in the preview (the API counts the same way). */
function readMinutes(sections: Section[]) {
  let n = 0;
  const count = (v: unknown) => {
    if (typeof v === "string") n += v.trim().split(/\s+/).filter(Boolean).length;
    else if (Array.isArray(v)) v.forEach((r) => Object.values(r as object).forEach(count));
  };
  sections.filter((s) => !s.hidden).forEach((s) => Object.values(s.data ?? {}).forEach(count));
  return Math.max(1, Math.round(n / 200));
}

type Msg = { ok: boolean; text: string } | null;

/** The post editor, as in the HouseholdMe admin: post settings, sections with a live preview, and a tab per language. */
export function PostEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<BlogPostInput>(() => ({ ...BLANK, sections: id ? [] : starterSections() }));
  const [loaded, setLoaded] = useState(!id);
  const [meta, setMeta] = useState<AdminBlogMeta | null>(null);
  const [lang, setLang] = useState<Locale>("en");
  const [selected, setSelected] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [split, setSplit] = useState(true);
  const [view, setView] = useState<"sections" | "preview">("sections");
  const [mobile, setMobile] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api.adminBlogMeta().then(setMeta, (e: Error) => setMsg({ ok: false, text: e.message }));
    if (!id) return;
    api.adminBlogPost(id).then(
      (p) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id: _id, publishedAt: at, updatedAt: _u, ...rest } = p;
        setForm(rest);
        setPublishedAt(at);
        setSelected(rest.sections[0]?.id ?? null);
        setLoaded(true);
      },
      (e: Error) => setMsg({ ok: false, text: e.message }),
    );
  }, [id]);

  const patch = (p: Partial<BlogPostInput>) => {
    setForm((f) => ({ ...f, ...p }));
    setDirty(true);
    setMsg(null);
  };
  const tr: BlogTranslation = lang === "en" ? EMPTY_TR : { ...EMPTY_TR, ...form.translations[lang] };
  const patchTr = (p: Partial<BlogTranslation>) => {
    setForm((f) => ({ ...f, translations: { ...f.translations, [lang]: { ...EMPTY_TR, ...f.translations[lang], ...p } } }));
    setDirty(true);
    setMsg(null);
  };
  /** Title, excerpt, SEO and sections are per language; everything else is shared. */
  const text = <K extends "title" | "excerpt" | "seoTitle" | "seoDescription">(k: K) => (lang === "en" ? form[k] : tr[k]);
  const setText = (k: "title" | "excerpt" | "seoTitle" | "seoDescription", v: string) => {
    if (lang !== "en") return patchTr({ [k]: v });
    patch(k === "title" && !slugTouched ? { title: v, slug: slugify(v) } : { [k]: v });
  };
  const sections = lang === "en" ? form.sections : tr.sections;
  const setSections = (s: Section[]) => (lang === "en" ? patch({ sections: s }) : patchTr({ sections: s }));

  const save = useCallback(
    async (override?: Partial<BlogPostInput>) => {
      const body = { ...form, ...override, slug: form.slug || slugify(form.title) };
      if (!body.title.trim()) return setMsg({ ok: false, text: "The English title is required." });
      setSaving(true);
      setMsg(null);
      try {
        const saved = await api.saveBlogPost(id ?? null, body);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id: newId, publishedAt: at, updatedAt: _u, ...rest } = saved;
        setForm(rest);
        setPublishedAt(at);
        setDirty(false);
        setSlugTouched(true);
        setMsg({ ok: true, text: `Saved ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` });
        if (!id) router.replace(`/admin/blog/${newId}`);
      } catch (e) {
        setMsg({ ok: false, text: (e as Error).message });
      } finally {
        setSaving(false);
      }
    },
    [form, id, router],
  );

  // Ctrl/⌘+S saves; leaving with unsaved changes asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        void save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [save, dirty]);

  async function remove() {
    if (!id) return;
    try {
      await api.deleteBlogPost(id);
      setDirty(false);
      router.push("/admin/blog");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }

  /** The post as the site shows it in the chosen language (English where there is no translation). */
  const shown = lang !== "en" && tr.sections.length ? tr.sections : form.sections;
  const previewPost: BlogPostFull = {
    slug: form.slug,
    title: (lang !== "en" && tr.title) || form.title,
    excerpt: (lang !== "en" && tr.excerpt) || form.excerpt,
    category: form.category,
    cover: form.cover,
    color: form.color,
    featured: form.featured,
    author: meta?.authors.find((a) => a.id === form.authorId)?.name ?? "Stakeforall",
    publishedAt: publishedAt ?? new Date().toISOString(),
    readMinutes: readMinutes(shown),
    sections: shown,
    seoTitle: "",
    seoDescription: "",
  };

  if (!loaded) return msg ? <ErrorBox error={msg.text} /> : <Loading />;

  const translating = lang !== "en";
  const enById = (sid: string) => form.sections.find((s) => s.id === sid);
  const liveUrl = id && form.published ? `/blog/${form.slug}` : null;

  const preview = (
    <div className="min-w-0 overflow-hidden rounded-2xl bg-paper ring-1 ring-line">
      <div className={`mx-auto h-[calc(100vh-11rem)] overflow-y-auto bg-white ${mobile ? "max-w-[390px] border-x border-line" : ""}`}>
        <LocaleProvider locale={lang} texts={fileTexts[lang]}>
          <PostArticle post={previewPost} selected={selected} preview />
        </LocaleProvider>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px]">
      {/* Title and save bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link href="/admin/blog" className="text-sm text-muted hover:text-ink">← All posts</Link>
          <h1 className="truncate text-2xl font-bold sm:text-3xl">{id ? form.title || "Untitled" : "New post"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {msg && <span className={`text-sm ${msg.ok ? "text-lime-deep" : "text-alert-ink"}`}>{msg.text}</span>}
          {dirty && !msg && <span className="text-sm text-muted">Unsaved changes</span>}
          {liveUrl && <a href={liveUrl} target="_blank" rel="noreferrer" className="btn-line">Open on site ↗</a>}
          {id &&
            (confirmDelete ? (
              <span className="flex items-center gap-1 rounded-xl bg-alert px-2 py-1 text-sm text-alert-ink">
                Delete for good?
                <button onClick={() => void remove()} className="rounded-lg bg-alert-ink px-2 py-0.5 font-semibold text-white">Delete</button>
                <button onClick={() => setConfirmDelete(false)} className="px-2 py-0.5 font-semibold">Keep</button>
              </span>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="btn-line text-alert-ink">Delete</button>
            ))}
          {form.published ? (
            <>
              <button disabled={saving} onClick={() => void save({ published: false })} className="btn-line">Unpublish</button>
              <button disabled={saving} onClick={() => void save()} className="btn-dark">{saving ? "Saving…" : "Update"}</button>
            </>
          ) : (
            <>
              <button disabled={saving} onClick={() => void save()} className="btn-line">{saving ? "Saving…" : "Save draft"}</button>
              <button disabled={saving} onClick={() => void save({ published: true })} className="btn-dark">Publish</button>
            </>
          )}
        </div>
      </div>

      {/* Language tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Language">
        {LOCALES.map((l) => {
          const done = l === "en" || !!form.translations[l]?.title;
          return (
            <button
              key={l}
              role="tab"
              aria-selected={lang === l}
              onClick={() => {
                setLang(l);
                setSelected(null);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${lang === l ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
            >
              {LOCALE_NAMES[l]}
              {!done && <span className="ml-1.5 font-normal opacity-60">· not translated</span>}
            </button>
          );
        })}
        {translating && (
          <span className="text-xs text-muted">Empty fields and sections show the English text on {l2host(lang)}.</span>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        {/* Post settings */}
        <aside className="space-y-4 self-start rounded-2xl bg-white p-4 ring-1 ring-line">
          <Text label={`Title${translating ? ` (${LOCALE_NAMES[lang]})` : ""}`} value={text("title")} placeholder={translating ? form.title : ""} onChange={(v) => setText("title", v)} />
          <Text
            label={`Summary${translating ? ` (${LOCALE_NAMES[lang]})` : ""}`}
            area
            value={text("excerpt")}
            placeholder={translating ? form.excerpt : ""}
            help="Shown on the blog cards and under the title."
            onChange={(v) => setText("excerpt", v)}
          />
          {!translating && (
            <>
              <label className="block">
                <span className="label">Web address</span>
                <input
                  value={form.slug}
                  placeholder="from the title"
                  onChange={(e) => {
                    setSlugTouched(true);
                    patch({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") });
                  }}
                  className="input"
                />
                <span className="mt-1 block truncate text-xs text-muted">stakeforall.com/blog/{form.slug || "…"}</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="label">Category</span>
                  <select value={form.category} onChange={(e) => patch({ category: e.target.value })} className="input">
                    {meta?.categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="label">Author</span>
                  <select value={form.authorId ?? ""} onChange={(e) => patch({ authorId: e.target.value || null })} className="input">
                    <option value="">Stakeforall</option>
                    {meta?.authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </label>
              </div>
              <fieldset className="rounded-xl p-3 ring-1 ring-line">
                <legend className="px-1 font-mono text-[11px] uppercase tracking-widest text-muted">Card</legend>
                <div className="flex items-end gap-3">
                  <label className="block w-24">
                    <span className="label">Big text</span>
                    <input value={form.cover} maxLength={4} placeholder="6m" onChange={(e) => patch({ cover: e.target.value })} className="input" />
                  </label>
                  <div className="flex flex-wrap gap-1.5 pb-1" role="radiogroup" aria-label="Card colour">
                    {meta?.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={form.color === c}
                        aria-label={c}
                        onClick={() => patch({ color: c })}
                        className={`size-7 rounded-lg ${COVER_BG[c]} ${form.color === c ? "ring-2 ring-ink ring-offset-2" : "ring-1 ring-line"}`}
                      />
                    ))}
                  </div>
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.featured} onChange={(e) => patch({ featured: e.target.checked })} className="size-4 accent-ink" />
                  Featured at the top of the blog
                </label>
              </fieldset>
            </>
          )}
          <fieldset className="space-y-3 rounded-xl p-3 ring-1 ring-line">
            <legend className="px-1 font-mono text-[11px] uppercase tracking-widest text-muted">Search engines{translating ? ` · ${LOCALE_NAMES[lang]}` : ""}</legend>
            <Text label="SEO title" value={text("seoTitle")} placeholder={text("title") || form.title} onChange={(v) => setText("seoTitle", v)} />
            <Text label="Meta description" area value={text("seoDescription")} placeholder={text("excerpt") || form.excerpt} onChange={(v) => setText("seoDescription", v)} />
          </fieldset>
          <p className="text-xs text-muted">
            Status: <strong>{form.published ? "Published" : "Draft"}</strong>. Ctrl/⌘+S saves.
          </p>
        </aside>

        {/* Sections and preview */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {!split &&
              (["sections", "preview"] as const).map((v) => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`rounded-lg px-3 py-1 text-sm font-semibold ${view === v ? "bg-ink text-white" : "ring-1 ring-line"}`}>
                  {v === "sections" ? "Sections" : "Preview"}
                </button>
              ))}
            <span className="flex-1" />
            <button onClick={() => setSplit(!split)} className="btn-line px-3 py-1 text-xs">{split ? "Full-width editor" : "Side-by-side preview"}</button>
            <button onClick={() => setMobile(!mobile)} aria-pressed={mobile} className="btn-line px-3 py-1 text-xs">{mobile ? "Mobile" : "Desktop"} preview</button>
          </div>

          {translating && tr.sections.length === 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-lime-soft/60 p-3 text-sm">
              <span>No {LOCALE_NAMES[lang]} text for the article yet, so the site shows the English sections.</span>
              <button
                onClick={() => {
                  patchTr({ sections: structuredClone(form.sections) });
                  setSelected(form.sections[0]?.id ?? null);
                }}
                className="btn-dark px-3 py-1.5 text-xs"
              >
                Start from the English sections
              </button>
            </div>
          )}

          <div className={split ? "grid gap-4 2xl:grid-cols-2" : ""}>
            {(split || view === "sections") && (
              <SectionsEditor sections={sections} onChange={setSections} selected={selected} onSelect={setSelected} fallback={translating ? enById : undefined} />
            )}
            {(split || view === "preview") && preview}
          </div>
        </div>
      </div>
    </div>
  );
}

const l2host = (l: Locale) => `${l}.stakeforall.com`;

function Text({ label, value, placeholder, help, area, onChange }: { label: string; value: string; placeholder?: string; help?: string; area?: boolean; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {area ? (
        <textarea value={value} placeholder={placeholder} rows={3} onChange={(e) => onChange(e.target.value)} className="input" />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="input" />
      )}
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}
    </label>
  );
}
