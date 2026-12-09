"use client";
/* eslint-disable @next/next/no-img-element -- blog pictures are resized when uploaded */

import Link from "next/link";
import { useCallback, useState } from "react";
import { COVER_BG, postDate } from "@/components/public/blog";
import { ErrorBox, Loading } from "@/components/ui";
import { useLocale, useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { BlogCard } from "@/lib/types";

export function BlogList() {
  const t = useT();
  const locale = useLocale();
  const { data, error, reload } = useResource(useCallback(() => api.blog(locale), [locale]));
  const [category, setCategory] = useState<string | null>(null);
  const posts = (data?.posts ?? []).filter((p) => !category || p.category === category);
  const featured = category ? null : (posts.find((p) => p.featured) ?? null);
  const rest = posts.filter((p) => p !== featured);

  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("Filter posts")}>
        {[null, ...(data?.categories ?? [])].map((c) => {
          const on = category === c;
          return (
            <button
              key={c ?? "all"}
              role="tab"
              aria-selected={on}
              onClick={() => setCategory(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${on ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
            >
              {c ? t(c) : t("All")}
            </button>
          );
        })}
      </div>

      {error && <div className="mt-8"><ErrorBox error={error} onRetry={() => void reload()} /></div>}
      {!data && !error && <Loading />}
      {data && posts.length === 0 && (
        <div className="mt-8 rounded-2xl bg-paper p-10 text-center">
          <p className="text-lg font-semibold">{data.posts.length ? t("No posts in this category yet.") : t("The first posts are on their way.")}</p>
          <p className="mt-2 text-muted">{t("Subscribe below to get one email when a sprint ends.")}</p>
        </div>
      )}

      {featured && (
        <Link href={`/blog/${featured.slug}`} className="card mt-8 grid grid-cols-1 overflow-hidden transition-shadow hover:shadow-lg md:grid-cols-2">
          {featured.coverImage ? (
            <img src={featured.coverImage} alt="" className="h-full min-h-52 w-full object-cover" />
          ) : (
            <div className={`flex min-h-52 items-end p-8 ${COVER_BG[featured.color] ?? "bg-lime"}`}>
              <span className="text-7xl font-bold sm:text-8xl">{featured.cover}</span>
            </div>
          )}
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="eyebrow">{t("Featured")} · {t(featured.category)} · {t("{n} min read", { n: featured.readMinutes })}</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">{featured.title}</h2>
            {featured.excerpt && <p className="mt-4 text-ink/75">{featured.excerpt}</p>}
            <p className="mt-4 text-sm text-muted">{featured.author} · {postDate(featured.publishedAt, locale)}</p>
            <span className="btn-dark mt-6 w-fit">{t("Read the post")}</span>
          </div>
        </Link>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rest.map((p) => <PostCard key={p.slug} p={p} />)}
      </div>
    </section>
  );
}

function PostCard({ p }: { p: BlogCard }) {
  const t = useT();
  const locale = useLocale();
  return (
    <Link href={`/blog/${p.slug}`} className="card flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      {p.coverImage ? (
        <img src={p.coverImage} alt="" loading="lazy" className="h-40 w-full object-cover" />
      ) : (
        <div className={`flex h-32 items-end px-6 pb-3 ${COVER_BG[p.color] ?? "bg-lime"}`}>
          <span className="text-5xl font-bold">{p.cover}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow">{t(p.category)} · {t("{n} min read", { n: p.readMinutes })}</p>
        <h3 className="mt-2 text-xl font-bold">{p.title}</h3>
        {p.excerpt && <p className="mt-2 text-[15px] text-ink/75">{p.excerpt}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-xs text-muted">{p.author} · {postDate(p.publishedAt, locale)}</span>
          <span className="btn-line py-1.5">{t("Read")}</span>
        </div>
      </div>
    </Link>
  );
}
