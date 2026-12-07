"use client";

import Link from "next/link";
import { useCallback, useEffect } from "react";
import { COVER_BG, PostBody, postDate } from "@/components/public/blog";
import { ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";

export function PostView({ slug }: { slug: string }) {
  const { data: post, error } = useResource(useCallback(() => api.blogPost(slug), [slug]));
  useEffect(() => {
    if (post) document.title = `${post.title} · Stakeforall`;
  }, [post]);

  if (error)
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 sm:px-6">
        <ErrorBox error={error} />
        <Link href="/blog" className="mt-6 inline-block font-semibold underline underline-offset-4">← All posts</Link>
      </div>
    );
  if (!post) return <Loading />;

  return (
    <article>
      <header className={`${COVER_BG[post.color] ?? "bg-lime"}`}>
        <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-20">
          <Link href="/blog" className="text-sm font-semibold underline underline-offset-4">← All posts</Link>
          <p className="mt-8 font-mono text-xs uppercase tracking-wider text-ink/70">{post.category} · {post.readMinutes} min read</p>
          <h1 className="mt-3 text-4xl leading-tight font-bold sm:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-5 text-lg text-ink/80">{post.excerpt}</p>}
          <p className="mt-6 text-sm text-ink/70">{post.author} · {postDate(post.publishedAt)}</p>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6 sm:py-16">
        <PostBody body={post.body} />
      </div>
    </article>
  );
}
