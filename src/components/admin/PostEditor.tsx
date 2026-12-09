"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PostArticle } from "@/app/[lang]/blog/[slug]/PostView";
import { COVER_BG } from "@/components/public/blog";
import { starterSections } from "@/components/sections/defs";
import { SectionsView } from "@/components/sections/SectionsView";
import { ErrorBox, Loading } from "@/components/ui";
import { LocaleProvider } from "@/i18n/client";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { fileTexts } from "@/i18n/dictionaries";
import { api } from "@/lib/api";
import { autoJsonLd, prettyHtml } from "@/lib/postCode";
import type { AdminBlogMeta, BlogImage, BlogPostFull, BlogPostInput, BlogTranslation, Section } from "@/lib/types";
import type { EditorView } from "@codemirror/view";
import { CodeField } from "./CodeField";
import { ImageField, MediaPicker } from "./MediaPicker";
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
  html: "",
  css: "",
  jsonLd: "",
  seoTitle: "",
  seoDescription: "",
  translations: {},
  category: "Sprints",
  cover: "",
  color: "lime",
  coverImage: null,
  featured: false,
  published: false,
  authorId: null,
};
const EMPTY_TR: BlogTranslation = { title: "", excerpt: "", sections: [], html: "", jsonLd: "", seoTitle: "", seoDescription: "" };

type Tab = "sections" | "html" | "css" | "jsonld" | "preview";
const TAB_LABELS: Record<Tab, string> = { sections: "Sections", html: "HTML", css: "CSS", jsonld: "JSON-LD", preview: "Preview" };

/** Visible words in HTML, for the "min read" of a hand-written post (the API counts the same way). */
const htmlWords = (h: string) =>
  h.replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").split(/\s+/).filter(Boolean).length;

function jsonError(text: string) {
  if (!text.trim()) return "";
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" ? "" : "JSON-LD must be an object or a list of objects.";
  } catch (e) {
    return `Not valid JSON: ${(e as Error).message}`;
  }
}

/** Words in the visible sections, for the "min read" in the preview (the API counts the same way). */
function sectionWords(sections: Section[]) {
  let n = 0;
  const count = (v: unknown) => {
    if (typeof v === "string") n += v.trim().split(/\s+/).filter(Boolean).length;
    else if (Array.isArray(v)) v.forEach((r) => Object.values(r as object).forEach(count));
  };
  sections.filter((s) => !s.hidden).forEach((s) => Object.values(s.data ?? {}).forEach(count));
  return n;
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
  const [tab, setTab] = useState<Tab>("sections");
  /** The post is written as HTML by hand instead of sections. */
  const [htmlMode, setHtmlMode] = useState(false);
  const [confirmSections, setConfirmSections] = useState(false);
  /** The HTML the sections make, shown read-only in the HTML tab. */
  const [generated, setGenerated] = useState("");
  const genRef = useRef<HTMLDivElement>(null);
  /** The HTML code editor, for "+ Image" at the cursor. */
  const htmlView = useRef<EditorView | null>(null);
  const [insertPicker, setInsertPicker] = useState(false);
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
        if (rest.html.trim()) {
          setHtmlMode(true);
          setTab("html");
        }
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

  /** The sections each language shows (English where there is no translation). */
  const sectionsFor = (l: Locale) => (l !== "en" && form.translations[l]?.sections?.length ? form.translations[l].sections : form.sections);
  const shown = sectionsFor(lang);
  const shownHtml = htmlMode ? (lang !== "en" && tr.html.trim()) || form.html : "";

  /** The HTML the sections make in a language, read from the hidden copy rendered below. */
  const sectionsHtml = (l: Locale) => prettyHtml(genRef.current?.querySelector(`[data-gen="${l}"]`)?.innerHTML ?? "");
  const openTab = (t: Tab, l: Locale = lang) => {
    if (t === "html" && !htmlMode) setGenerated(sectionsHtml(l));
    setTab(t);
  };
  /** "Edit HTML by hand": every language's sections become its HTML. The sections are kept, unused, until switched back. */
  const toHtmlMode = () => {
    const translations = Object.fromEntries(
      Object.entries(form.translations).map(([l, t]) => [l, { ...EMPTY_TR, ...t, html: t.sections?.length ? sectionsHtml(l as Locale) : t.html ?? "" }]),
    );
    patch({ html: sectionsHtml("en") || "<p></p>", translations });
    setHtmlMode(true);
    setTab("html");
  };
  /** Back to the sections: the hand-written HTML of every language is dropped. */
  const toSectionsMode = () => {
    const translations = Object.fromEntries(Object.entries(form.translations).map(([l, t]) => [l, { ...EMPTY_TR, ...t, html: "" }]));
    patch({ html: "", translations });
    setHtmlMode(false);
    setConfirmSections(false);
    setTab("sections");
  };
  const previewPost: BlogPostFull = {
    slug: form.slug,
    title: (lang !== "en" && tr.title) || form.title,
    excerpt: (lang !== "en" && tr.excerpt) || form.excerpt,
    category: form.category,
    cover: form.cover,
    color: form.color,
    coverImage: form.coverImage,
    featured: form.featured,
    author: meta?.authors.find((a) => a.id === form.authorId)?.name ?? "Stakeforall",
    publishedAt: publishedAt ?? new Date().toISOString(),
    readMinutes: Math.max(1, Math.round((shownHtml ? htmlWords(shownHtml) : sectionWords(shown)) / 200)),
    sections: shownHtml ? [] : shown,
    html: shownHtml,
    css: form.css,
    jsonLd: "",
    seoTitle: (lang !== "en" && tr.seoTitle) || form.seoTitle,
    seoDescription: (lang !== "en" && tr.seoDescription) || form.seoDescription,
  };
  const jsonLdText = lang === "en" ? form.jsonLd : tr.jsonLd;
  const setJsonLd = (v: string) => (lang === "en" ? patch({ jsonLd: v }) : patchTr({ jsonLd: v }));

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

  /** Puts a picture at the cursor in the HTML editor (or at the end, if the editor isn't ready). */
  function insertImage(img: BlogImage) {
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const tag = `<img src="${img.url}" alt="${esc(img.alt)}"${img.width ? ` width="${img.width}" height="${img.height}"` : ""} loading="lazy">`;
    const view = htmlView.current;
    if (view) {
      view.dispatch(view.state.replaceSelection(tag));
      view.focus();
      return;
    }
    const current = translating ? tr.html : form.html;
    if (translating) patchTr({ html: `${current}\n${tag}` });
    else patch({ html: `${current}\n${tag}` });
  }

  function editorPane() {
    if (tab === "css")
      return (
        <>
          <Hint>
            Extra CSS for this post, the same in every language. It only reaches the article: <code>.box {"{…}"}</code> applies as{" "}
            <code>.post-body .box {"{…}"}</code>, and <code>:scope {"{…}"}</code> styles the article itself.
          </Hint>
          <CodeField lang="css" label="CSS" value={form.css} placeholder={"/* e.g. */\n.callout { background: #dfee9e; padding: 1rem; border-radius: 1rem; }"} onChange={(v) => patch({ css: v })} />
        </>
      );
    if (tab === "jsonld") {
      const err = jsonError(jsonLdText);
      return (
        <>
          <Hint>
            {jsonLdText.trim() ? (
              <>Structured data for search engines{translating ? ` on ${l2host(lang)}` : ""}. Clear it to go back to the automatic data.</>
            ) : (
              <>
                Empty: the page gets an automatic <code>BlogPosting</code> (title, description, author, date){translating ? ", from this language's text" : ""}.{" "}
                <button onClick={() => setJsonLd(JSON.stringify(autoJsonLd(previewPost, lang), null, 2))} className="font-semibold underline underline-offset-4">
                  Start from the automatic data
                </button>
              </>
            )}
            {err && <span className="mt-1 block font-semibold text-alert-ink">{err}</span>}
          </Hint>
          <CodeField lang="json" label="JSON-LD" value={jsonLdText} placeholder={translating ? form.jsonLd : ""} onChange={setJsonLd} />
        </>
      );
    }
    if (tab === "html" && !htmlMode)
      return (
        <>
          <Hint>
            <span>This HTML is made from the sections{translating ? ` (${LOCALE_NAMES[lang]})` : ""} and follows them.</span>
            <button onClick={toHtmlMode} className="btn-dark ml-auto px-3 py-1.5 text-xs">Edit HTML by hand</button>
          </Hint>
          <CodeField lang="html" label="HTML (read only)" value={generated} readOnly />
        </>
      );
    if (tab === "html") {
      const missing = translating && !tr.html.trim();
      return (
        <>
          <Hint>
            {missing ? (
              <>
                <span>No {LOCALE_NAMES[lang]} HTML yet, so {l2host(lang)} shows the English HTML.</span>
                <button onClick={() => patchTr({ html: form.html })} className="btn-dark ml-auto px-3 py-1.5 text-xs">Start from the English HTML</button>
              </>
            ) : (
              <span>Written by hand{translating ? ` · ${LOCALE_NAMES[lang]}` : ""}. Links to other sites open in a new tab.</span>
            )}
            {!missing && (
              <button onClick={() => setInsertPicker(true)} title="Upload or pick a picture and put it at the cursor" className="btn-line px-3 py-1.5 text-xs">
                + Image
              </button>
            )}
            {!translating &&
              (confirmSections ? (
                <span className="ml-auto flex items-center gap-1 rounded-lg bg-alert px-2 py-1 text-alert-ink">
                  Drop the HTML of every language?
                  <button onClick={toSectionsMode} className="rounded bg-alert-ink px-2 py-0.5 font-semibold text-white">Back to sections</button>
                  <button onClick={() => setConfirmSections(false)} className="px-2 py-0.5 font-semibold">Keep</button>
                </span>
              ) : (
                <button onClick={() => setConfirmSections(true)} className="btn-line ml-auto px-3 py-1.5 text-xs">Back to sections</button>
              ))}
          </Hint>
          <CodeField
            lang="html"
            label="HTML"
            value={translating ? tr.html : form.html}
            placeholder={translating ? "Empty: the English HTML is shown" : "<h2>…</h2>\n<p>…</p>"}
            onChange={(v) => (translating ? patchTr({ html: v }) : patch({ html: v }))}
            onReady={(v) => {
              htmlView.current = v;
            }}
          />
          <MediaPicker open={insertPicker} onClose={() => setInsertPicker(false)} onPick={insertImage} />
        </>
      );
    }
    return (
      <>
        {translating && tr.sections.length === 0 && (
          <Hint>
            <span>No {LOCALE_NAMES[lang]} text for the article yet, so the site shows the English sections.</span>
            <button
              onClick={() => {
                patchTr({ sections: structuredClone(form.sections) });
                setSelected(form.sections[0]?.id ?? null);
              }}
              className="btn-dark ml-auto px-3 py-1.5 text-xs"
            >
              Start from the English sections
            </button>
          </Hint>
        )}
        <SectionsEditor sections={sections} onChange={setSections} selected={selected} onSelect={setSelected} fallback={translating ? enById : undefined} />
      </>
    );
  }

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
                if (tab === "html") openTab("html", l);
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[300px_1fr]">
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
              <ImageField
                label="Cover image"
                value={form.coverImage ?? ""}
                onChange={(v) => patch({ coverImage: v.trim() || null })}
                help="Optional. Shown on the blog card and at the top of the post. Without one, the card shows its colour and big text."
              />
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

        {/* Sections / HTML / CSS / JSON-LD, and the preview */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-1 border-b border-line" role="tablist" aria-label="Edit">
            {(["sections", "html", "css", "jsonld", "preview"] as Tab[])
              .filter((t) => (t !== "sections" || !htmlMode) && (t !== "preview" || !split))
              .map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => openTab(t)}
                  className={`-mb-px rounded-t-lg px-4 py-2 text-sm font-semibold ${tab === t ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
                >
                  {TAB_LABELS[t]}
                </button>
              ))}
            <span className="flex-1" />
            <button
              onClick={() => {
                setSplit(!split);
                if (tab === "preview") setTab(htmlMode ? "html" : "sections");
              }}
              className="btn-line mb-1 px-3 py-1 text-xs"
            >
              {split ? "Full-width editor" : "Side-by-side preview"}
            </button>
            <button onClick={() => setMobile(!mobile)} aria-pressed={mobile} className="btn-line mb-1 px-3 py-1 text-xs">{mobile ? "Mobile" : "Desktop"} preview</button>
          </div>

          <div className={split ? "grid grid-cols-1 gap-4 2xl:grid-cols-2" : ""}>
            {tab !== "preview" && <div className="min-w-0">{editorPane()}</div>}
            {(split || tab === "preview") && preview}
          </div>
          <p className="mt-2 text-xs text-muted">
            {htmlMode
              ? "The HTML is the article body, shown under the post header with the site's styles. Scripts, forms and event handlers are removed when saving."
              : "The site builds the article from the sections."}{" "}
            Ctrl/⌘+S saves.
          </p>
        </div>

        {/* The sections of every language, rendered out of sight, so the HTML tab can show the HTML they make. */}
        {!htmlMode && (
          <div ref={genRef} hidden aria-hidden>
            {LOCALES.map((l) => (
              <div key={l} data-gen={l}>
                <LocaleProvider locale={l} texts={fileTexts[l]}>
                  <SectionsView sections={sectionsFor(l)} />
                </LocaleProvider>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const l2host = (l: Locale) => `${l}.stakeforall.com`;

function Hint({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-lime-soft/50 px-3 py-2 text-sm [&_code]:rounded [&_code]:bg-white/70 [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs">{children}</div>;
}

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
