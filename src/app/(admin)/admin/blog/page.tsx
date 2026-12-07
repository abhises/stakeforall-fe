"use client";
/* eslint-disable @next/next/no-img-element -- blog pictures are resized when uploaded */

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { COVER_BG } from "@/components/public/blog";
import { ErrorBox, Loading, PageHeader } from "@/components/ui";
import { API_URL, api } from "@/lib/api";
import type { AdminBlogMeta, AdminBlogRow } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Posts />
    </AdminOnly>
  );
}

const PAGE_SIZES = [10, 25, 50];

/** All posts, as in the HouseholdMe admin: search, filters, a table and pages. */
function Posts() {
  const [meta, setMeta] = useState<AdminBlogMeta | null>(null);
  const [rows, setRows] = useState<AdminBlogRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.adminBlogMeta().then(setMeta, (e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      api.adminBlogPosts({ page, pageSize, q: q.trim(), status, category }).then(
        (r) => {
          setRows(r.items);
          setTotal(r.total);
          setError(null);
        },
        (e: Error) => setError(e.message),
      );
    }, 200);
    return () => clearTimeout(timer);
  }, [page, pageSize, q, status, category]);

  /** A new search or filter starts again on page 1. */
  const filter = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setPage(1);
  };
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Admin area"
        title="Posts"
        actions={
          <>
            <a href={`${API_URL}/admin/blog/subscribers.csv`} className="btn-line">
              Subscribers{meta ? ` (${meta.subscribers})` : ""} · CSV
            </a>
            <Link href="/admin/blog/new" className="btn-dark">+ New post</Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={filter(setQ)} placeholder="Search title or web address" aria-label="Search posts" className="input max-w-xs" />
        <select value={status} onChange={filter(setStatus)} aria-label="Status" className="input w-auto">
          <option value="">Any status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select value={category} onChange={filter(setCategory)} aria-label="Category" className="input w-auto">
          <option value="">All categories</option>
          {meta?.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {error && <div className="mb-4"><ErrorBox error={error} /></div>}
      {!rows ? (
        !error && <Loading />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left font-mono text-[11px] uppercase tracking-wider text-muted">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Languages</th>
                <th className="px-4 py-3 font-medium">Author</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0 hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.coverImage ? (
                        <img src={p.coverImage} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${COVER_BG[p.color] ?? "bg-lime"}`}>
                          {p.cover}
                        </span>
                      )}
                      <div className="min-w-0">
                        <Link href={`/admin/blog/${p.id}`} className="font-semibold hover:underline">{p.title}</Link>
                        {p.featured && <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">Featured</span>}
                        <p className="truncate text-xs text-muted">/blog/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${p.published ? "bg-lime-soft" : "bg-paper text-muted ring-1 ring-line"}`}>
                      {p.published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.category}</td>
                  <td className="px-4 py-3">
                    <span className="flex gap-1">
                      {p.languages.map((l) => (
                        <span key={l} className="rounded bg-paper px-1.5 py-0.5 font-mono text-[11px] uppercase ring-1 ring-line">{l}</span>
                      ))}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.author ?? "Stakeforall"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{new Date(p.updatedAt).toLocaleDateString("en-GB")}</td>
                  <td className="px-4 py-3 text-right">
                    {p.published ? (
                      <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className="btn-line px-3 py-1 text-xs">View ↗</a>
                    ) : (
                      <Link href={`/admin/blog/${p.id}`} className="btn-line px-3 py-1 text-xs">Edit</Link>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted">
                    {q || status || category ? "No posts match." : "No posts yet. Write the first one with “+ New post”."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {rows && total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap gap-1">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-line px-3 py-1 text-xs">‹ Prev</button>
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2)
              .map((n, i, list) => (
                <span key={n} className="flex gap-1">
                  {i > 0 && n - list[i - 1]! > 1 && <span className="px-1 text-muted">…</span>}
                  <button
                    onClick={() => setPage(n)}
                    aria-current={n === page ? "page" : undefined}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ring-1 ${n === page ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
                  >
                    {n}
                  </button>
                </span>
              ))}
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="btn-line px-3 py-1 text-xs">Next ›</button>
          </div>
          <div className="flex items-center gap-3 text-muted">
            <label className="flex items-center gap-2">
              Per page
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="input w-auto py-1">
                {PAGE_SIZES.map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <span>Showing {from}–{Math.min(total, page * pageSize)} of {total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
