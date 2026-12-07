"use client";
/* eslint-disable @next/next/no-img-element -- blog pictures are resized when uploaded */

import Link from "next/link";
import { useCallback, useEffect } from "react";
import { COVER_BG, postDate } from "@/components/public/blog";
import { SectionsView } from "@/components/sections/SectionsView";
import { ErrorBox, Loading } from "@/components/ui";
import { useLocale, useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import { autoJsonLd, jsonLdScript, scopeCss } from "@/lib/postCode";
import type { BlogPostFull } from "@/lib/types";

export function PostView({ slug }: { slug: string }) {
  const t = useT();
  const locale = useLocale();
  const { data: post, error } = useResource(useCallback(() => api.blogPost(slug, locale), [slug, locale]));
  useEffect(() => {
    if (post) document.title = `${post.seoTitle || post.title} · Stakeforall`;
  }, [post]);

  if (error)
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 sm:px-6">
        <ErrorBox error={error} />
        <Link href="/blog" className="mt-6 inline-block font-semibold underline underline-offset-4">← {t("All posts")}</Link>
      </div>
    );
  if (!post) return <Loading />;
  return <PostArticle post={post} />;
}

/** The post page body; the admin editor's preview uses it too. */
export function PostArticle({ post, selected, preview }: { post: BlogPostFull; selected?: string | null; preview?: boolean }) {
  const t = useT();
  const locale = useLocale();
  return (
    <article>
      <header className={COVER_BG[post.color] ?? "bg-lime"}>
        <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-20">
          {preview ? (
            <span className="text-sm font-semibold underline underline-offset-4">← {t("All posts")}</span>
          ) : (
            <Link href="/blog" className="text-sm font-semibold underline underline-offset-4">← {t("All posts")}</Link>
          )}
          <p className="mt-8 font-mono text-xs uppercase tracking-wider text-ink/70">
            {t(post.category)} · {t("{n} min read", { n: post.readMinutes })}
          </p>
          <h1 className="mt-3 text-4xl leading-tight font-bold sm:text-5xl">{post.title || "Untitled"}</h1>
          {post.excerpt && <p className="mt-5 text-lg text-ink/80">{post.excerpt}</p>}
          <p className="mt-6 text-sm text-ink/70">{post.author} · {postDate(post.publishedAt, locale)}</p>
        </div>
      </header>
      {post.coverImage && (
        <div className="mx-auto max-w-4xl px-5 pt-10 sm:px-6 sm:pt-14">
          <img src={post.coverImage} alt="" className="aspect-[16/9] w-full rounded-2xl bg-paper object-cover" />
        </div>
      )}
      <div className="post-body px-5 py-12 sm:px-6 sm:py-16">
        {post.css.trim() && <style>{scopeCss(post.css)}</style>}
        {post.html ? (
          // Cleaned by the API when saved: no scripts, event handlers or javascript: links.
          <div className="post-html mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: post.html }} />
        ) : (
          <SectionsView sections={post.sections} selected={selected} />
        )}
      </div>
      {!preview && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(post.jsonLd, autoJsonLd(post, locale)) }} />
      )}
    </article>
  );
}
