"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { Avatar, ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { ago } from "@/lib/format";
import { useNow, useResource } from "@/lib/hooks";
import { linkHost, videoEmbed } from "@/lib/video";

export function PostView({ id }: { id: string }) {
  const router = useRouter();
  const now = useNow();
  const fetcher = useCallback(() => api.learningPost(id), [id]);
  const { data: p, error, reload } = useResource(fetcher);
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    return fn().then(reload, (e: Error) => {
      setActionError(e.message);
      throw e;
    });
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!p) return <Loading />;
  const videos = p.links.map((l) => ({ link: l, embed: videoEmbed(l) })).filter((v): v is { link: string; embed: string } => !!v.embed);

  return (
    <div className="mx-auto max-w-4xl">
      <p className="mb-5 font-mono text-xs text-muted">
        <Link href="/learning" className="hover:text-ink">
          Learning center
        </Link>{" "}
        / <span className="text-ink">{p.title}</span>
      </p>
      {actionError && (
        <div className="mb-4">
          <ErrorBox error={actionError} />
        </div>
      )}

      <article className="card p-5 sm:p-7">
        {p.skills.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {p.skills.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
        )}
        <h1 className="text-2xl font-bold sm:text-3xl">{p.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-muted">
          <span className="font-medium text-ink">{p.author.name}</span>
          {p.project && (
            <>
              ·
              <Link href={`/projects/${p.project.slug}`} className="hover:text-ink hover:underline">
                {p.project.name}
              </Link>
            </>
          )}
          {now && <> · {ago(p.createdAt, now)}</>}
        </p>

        {p.description && <p className="mt-5 leading-relaxed whitespace-pre-line">{p.description}</p>}

        {videos.map((v) => (
          <div key={v.link} className="mt-5 aspect-video overflow-hidden rounded-xl bg-ink">
            <iframe
              src={v.embed}
              title={`Video: ${p.title}`}
              className="size-full"
              allow="fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ))}

        {p.links.length > 0 && (
          <ul className="mt-5 space-y-2">
            {p.links.map((l) => (
              <li key={l}>
                <a
                  href={l}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-3 rounded-xl bg-paper px-4 py-3 text-sm hover:bg-line/60"
                >
                  <span className="font-semibold">{linkHost(l)}</span>
                  <span className="min-w-0 flex-1 truncate text-muted">{l}</span>
                  <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <button onClick={() => void act(() => api.likeLearning(p.id)).catch(() => undefined)} aria-pressed={p.likedByYou} className={p.likedByYou ? "btn-dark py-1.5" : "btn-line py-1.5"}>
            {p.likedByYou ? "♥" : "♡"} {p.likes} like{p.likes === 1 ? "" : "s"}
          </button>
          {p.canDelete &&
            (confirmDelete ? (
              <span className="ml-auto flex items-center gap-2 text-sm">
                Delete this post?
                <button
                  onClick={() => void act(() => api.deleteLearning(p.id)).then(() => router.push("/learning"), () => undefined)}
                  className="btn py-1.5 bg-alert-ink text-white hover:opacity-90"
                >
                  Delete
                </button>
                <button onClick={() => setConfirmDelete(false)} className="btn-line py-1.5">
                  Keep
                </button>
              </span>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="ml-auto text-sm text-muted hover:text-alert-ink">
                Delete post
              </button>
            ))}
        </div>

        <section className="mt-8 border-t border-line pt-6">
          <h2 className="text-lg font-bold">Comments · {p.commentList.length}</h2>
          <ul className="mt-4 space-y-4">
            {p.commentList.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar initials={c.initials} size="sm" />
                <div>
                  <p className="text-sm">
                    <span className="font-semibold">{c.author}</span> <span className="text-xs text-muted">{now ? ago(c.createdAt, now) : ""}</span>
                  </p>
                  <p className="text-sm whitespace-pre-line">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void act(() => api.commentLearning(p.id, comment)).then(() => setComment(""), () => undefined);
            }}
            className="mt-5 flex gap-2"
          >
            <input value={comment} onChange={(e) => setComment(e.target.value)} required maxLength={2000} placeholder="Add a comment" className="input" />
            <button className="btn-dark">Post</button>
          </form>
        </section>
      </article>
    </div>
  );
}
