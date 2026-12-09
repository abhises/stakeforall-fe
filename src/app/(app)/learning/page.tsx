"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Authed } from "@/components/app/AppShell";
import { useSession } from "@/components/AuthProvider";
import { LoadMore } from "@/components/InfiniteList";
import { Empty, ErrorBox, Loading, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { usePaged, useResource } from "@/lib/hooks";
import type { LearningPost } from "@/lib/types";
import { isVideo } from "@/lib/video";
import { ShareForm } from "./ShareForm";

export default function Page() {
  return (
    <Authed>
      <LearningCenter />
    </Authed>
  );
}

function LearningCenter() {
  const me = useSession();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [skill, setSkill] = useState("");
  const [project, setProject] = useState("");
  const [sort, setSort] = useState("new");
  const [sharing, setSharing] = useState(false);
  const filtersFetcher = useCallback(() => api.learningFilters(), []);
  const { data: filters } = useResource(filtersFetcher);

  // Search as you type, once typing pauses.
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const fetcher = useCallback(
    (offset: number, limit: number) => api.learning({ q: q || undefined, skill: skill || undefined, project: project || undefined, sort }, offset, limit),
    [q, skill, project, sort],
  );
  const { data, total, error, reload, loader } = usePaged(fetcher, 12);
  const filtered = !!(q || skill || project);

  const pick = (kind: "skill" | "project", value: string) => {
    if (kind === "skill") setSkill((cur) => (cur === value ? "" : value));
    else setProject((cur) => (cur === value ? "" : value));
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted">
          stakeforall.com / <span className="text-ink">Learning center</span>
        </p>
        {me.role !== "observer" && (
          <button onClick={() => setSharing(true)} className="btn-dark py-2">
            + Share something
          </button>
        )}
      </div>

      <header className="card flex items-center gap-4 p-5 sm:p-6">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-ink text-lime" aria-hidden>
          <BulbIcon />
        </span>
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Learning center</h1>
          <p className="mt-1 text-sm text-muted">Share what you learned, quick tips, or a screencast of what you can do or plan to build.</p>
        </div>
      </header>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search</span>
          <SearchIcon />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search titles, descriptions and skills…"
            className="input bg-white py-2 pl-9"
          />
        </label>
        <select value={skill} onChange={(e) => setSkill(e.target.value)} className="input bg-white py-2 lg:w-44" aria-label="Skill">
          <option value="">Skill: All skills</option>
          {filters?.skills.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={project} onChange={(e) => setProject(e.target.value)} className="input bg-white py-2 lg:w-44" aria-label="Project">
          <option value="">Project: Any project</option>
          {filters?.projects.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input bg-white py-2 lg:w-40" aria-label="Sort">
          <option value="new">Newest first</option>
          <option value="liked">Most liked</option>
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {filters && filters.popular.length > 0 && (
          <>
            <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-muted">Popular</span>
            {filters.popular.map((c) => {
              const on = c.kind === "skill" ? skill === c.value : project === c.value;
              return (
                <button
                  key={`${c.kind}-${c.value}`}
                  onClick={() => pick(c.kind, c.value)}
                  aria-pressed={on}
                  className={`rounded-md px-2 py-0.5 text-xs font-medium ring-1 ${on ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"}`}
                >
                  {c.label}
                </button>
              );
            })}
          </>
        )}
        {filtered && (
          <button
            onClick={() => {
              setText("");
              setQ("");
              setSkill("");
              setProject("");
            }}
            className="px-2 text-xs text-muted underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
        {data && (
          <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-muted">
            {total} result{total === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="mt-4">
        {error && <ErrorBox error={error} onRetry={() => void reload()} />}
        {!data && !error && <Loading />}
        {data?.length === 0 &&
          (filtered ? (
            <Empty>Nothing matches these filters yet.</Empty>
          ) : (
            <Empty>Nothing shared yet. Be the first: a quick tip or a short screencast is plenty.</Empty>
          ))}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((p) => <PostCard key={p.id} p={p} />)}
        </div>
        <LoadMore {...loader} noun="posts" />
      </div>

      <Modal open={sharing} onClose={() => setSharing(false)} title="Share something">
        <ShareForm
          knownSkills={filters?.skills ?? []}
          onCancel={() => setSharing(false)}
          onShared={(id) => {
            setSharing(false);
            router.push(`/learning/${id}`);
          }}
        />
      </Modal>
    </div>
  );
}

function PostCard({ p }: { p: LearningPost }) {
  const video = p.links.some(isVideo);
  return (
    <Link href={`/learning/${p.id}`} className="card group flex flex-col p-3 transition-shadow hover:shadow-md">
      {video ? (
        <div className="flex aspect-[16/6] items-center justify-center rounded-xl bg-ink">
          <span className="flex size-10 items-center justify-center rounded-full bg-lime text-ink transition-transform group-hover:scale-110" aria-hidden>
            ▶
          </span>
          <span className="sr-only">Has a video</span>
        </div>
      ) : (
        p.description && (
          <blockquote className="line-clamp-3 rounded-xl bg-paper p-3 text-sm text-ink/80 italic">“{p.description}”</blockquote>
        )
      )}
      <div className="flex flex-1 flex-col px-1 pt-3 pb-1">
        {p.skills.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {p.skills.slice(0, 4).map((s) => (
              <span key={s} className="chip px-1.5 text-[10px]">
                {s}
              </span>
            ))}
          </div>
        )}
        <h2 className="font-semibold leading-snug group-hover:underline">{p.title}</h2>
        <p className="mt-1 text-xs text-muted">
          {p.author.name}
          {p.project && ` · ${p.project.name}`}
        </p>
        <p className="mt-auto pt-2 text-xs text-muted">
          {p.likedByYou ? "♥" : "♡"} {p.likes} like{p.likes === 1 ? "" : "s"} · {p.comments} comment{p.comments === 1 ? "" : "s"}
        </p>
      </div>
    </Link>
  );
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.5 13.5 3.5 3.5" />
    </svg>
  );
}
