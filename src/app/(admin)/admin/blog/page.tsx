"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { COVER_BG, postDate } from "@/components/public/blog";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { API_URL, api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { AdminBlog } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <BlogAdmin />
    </AdminOnly>
  );
}

type Post = AdminBlog["posts"][number];

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

function BlogAdmin() {
  const { data, error, reload } = useResource(api.adminBlog);
  const [editing, setEditing] = useState<Post | "new" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  if (editing && data)
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader eyebrow="Admin area · Blog" title={editing === "new" ? "New post" : "Edit post"} />
        <Editor
          post={editing === "new" ? null : editing}
          blog={data}
          onDone={() => {
            setEditing(null);
            void reload();
          }}
        />
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Blog" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Published posts show on <Link href="/blog" className="underline underline-offset-4">stakeforall.com/blog</Link>.
          {data && <> {data.subscribers} newsletter subscriber{data.subscribers === 1 ? "" : "s"}.</>}
        </p>
        <div className="flex gap-2">
          {data && data.subscribers > 0 && (
            <a href={`${API_URL}/admin/blog/subscribers.csv`} className="btn-line">Download subscribers (CSV)</a>
          )}
          <button onClick={() => setEditing("new")} className="btn-dark">New post</button>
        </div>
      </div>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data && data.posts.length === 0 && <Empty>No posts yet. Write the first one.</Empty>}
      <div className="space-y-3">
        {data?.posts.map((p) => (
          <article key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
            <span className={`flex size-14 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${COVER_BG[p.color] ?? "bg-lime"}`}>{p.cover}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold">{p.title}</h2>
                <span className={`chip ${p.published ? "bg-lime" : ""}`}>{p.published ? "Published" : "Draft"}</span>
                {p.featured && <span className="chip bg-ink text-white">Featured</span>}
              </div>
              <p className="text-sm text-muted">
                {p.category} · {p.author} · {postDate(p.publishedAt)} · /blog/{p.slug}
              </p>
            </div>
            <div className="flex gap-2">
              {p.published && <Link href={`/blog/${p.slug}`} className="btn-line py-1.5">View</Link>}
              <button onClick={() => setEditing(p)} className="btn-line py-1.5">Edit</button>
              {confirmDelete === p.id ? (
                <>
                  <button
                    onClick={() => {
                      setConfirmDelete(null);
                      setActionError(null);
                      api.deleteBlogPost(p.id).then(reload, (e: Error) => setActionError(e.message));
                    }}
                    className="btn rounded-xl bg-alert py-1.5 text-alert-ink"
                  >
                    Yes, delete
                  </button>
                  <button onClick={() => setConfirmDelete(null)} className="btn-line py-1.5">Cancel</button>
                </>
              ) : (
                <button onClick={() => setConfirmDelete(p.id)} className="btn-line py-1.5 text-alert-ink">Delete</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Editor({ post, blog, onDone }: { post: Post | null; blog: AdminBlog; onDone: () => void }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [color, setColor] = useState(post?.color ?? "lime");
  const [cover, setCover] = useState(post?.cover ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>, published: boolean) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api.saveBlogPost(post?.id ?? null, {
        title,
        slug,
        excerpt: String(f.get("excerpt") ?? ""),
        body: String(f.get("body") ?? ""),
        category: String(f.get("category")),
        cover,
        color,
        featured: f.get("featured") === "on",
        published,
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  // The submit button that was pressed decides published or draft.
  const [publish, setPublish] = useState(post?.published ?? false);

  return (
    <form onSubmit={(e) => void submit(e, publish)} className="card space-y-5 p-6">
      <label className="block">
        <span className="label">Title</span>
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          required
          maxLength={160}
          className="input"
        />
      </label>
      <label className="block">
        <span className="label">Web address</span>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">stakeforall.com/blog/</span>
          <input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            required
            maxLength={100}
            className="input"
          />
        </div>
      </label>
      <label className="block">
        <span className="label">Short summary (shown in the list)</span>
        <textarea name="excerpt" defaultValue={post?.excerpt ?? ""} rows={2} maxLength={300} className="input" />
      </label>
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="block">
          <span className="label">Category</span>
          <select name="category" defaultValue={post?.category ?? blog.categories[0]} className="input">
            {blog.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">Card text (up to 4 characters)</span>
          <input value={cover} onChange={(e) => setCover(e.target.value)} maxLength={4} placeholder="6m" className="input" />
        </label>
        <fieldset>
          <legend className="label">Card colour</legend>
          <div className="flex gap-2">
            {blog.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={c}
                aria-pressed={color === c}
                className={`size-9 rounded-lg ring-1 ring-line ${COVER_BG[c]} ${color === c ? "outline-2 outline-offset-2 outline-ink" : ""}`}
              />
            ))}
          </div>
        </fieldset>
      </div>
      <label className="block">
        <span className="label">Text</span>
        <textarea name="body" defaultValue={post?.body ?? ""} rows={18} maxLength={50000} className="input font-mono text-sm" />
        <span className="mt-1 block text-xs text-muted">
          Leave an empty line between paragraphs. Start a line with &quot;## &quot; for a heading, or &quot;- &quot; for a list item.
        </span>
      </label>
      <label className="flex w-fit items-center gap-2 text-sm">
        <input name="featured" type="checkbox" defaultChecked={post?.featured ?? false} className="size-4 accent-ink" />
        Feature this post at the top of the blog
      </label>
      {error && <ErrorBox error={error} />}
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => setPublish(true)} className="btn-dark">
          {busy && publish ? "Saving…" : post?.published ? "Save" : "Publish"}
        </button>
        <button disabled={busy} onClick={() => setPublish(false)} className="btn-line">
          {post?.published ? "Unpublish (back to draft)" : "Save as draft"}
        </button>
        <button type="button" onClick={onDone} className="btn-line">Cancel</button>
      </div>
    </form>
  );
}
