"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AuthProvider";
import { Empty, ErrorBox, Field, Loading, Modal } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { ago, ALL_SKILLS, pts } from "@/lib/format";
import { useNow, usePaged } from "@/lib/hooks";

/** Help requests: small jobs from any startup. Used on /help and in the community page. */
export function Help({ onChange }: { onChange?: () => void }) {
  const me = useSession();
  const now = useNow();
  const [matches, setMatches] = useState(false);
  const fetcher = useCallback((offset: number, limit: number) => api.help(matches, offset, limit), [matches]);
  const { data, error, reload, loader } = usePaged(fetcher, 12);
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    fn().then(
      () => Promise.all([reload(), onChange?.()]),
      (e: Error) => setActionError(e.message),
    );
  };

  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.askHelp({ project: String(f.get("project")), skill: String(f.get("skill")), title: String(f.get("title")), hours: Number(f.get("hours")) });
      setOpen(false);
      await reload();
      onChange?.();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={matches} onChange={(e) => setMatches(e.target.checked)} className="accent-ink" />
          Matches my skills
        </label>
        {me.myProjects.length > 0 && <button onClick={() => setOpen(true)} className="btn-dark">+ Ask for help</button>}
      </div>
      {actionError && <div className="mb-3"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty>No open help requests{matches ? " for your skills" : ""}.</Empty>}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data?.map((h) => (
          <article key={h.id} className="card flex flex-col p-5">
            <div className="flex flex-wrap gap-1.5">
              <Link href={`/projects/${h.project.slug}`} className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">{h.project.name}</Link>
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${h.matchesYou ? "bg-lime" : "bg-paper"}`}>{h.skill}</span>
            </div>
            <h3 className="mt-3 font-semibold">{h.title}</h3>
            <p className="mt-1 text-xs text-muted">Asked by {h.askedByYou ? "you" : h.askedBy.name} · {now ? ago(h.createdAt, now) : ""}</p>
            <div className="mt-auto flex items-center justify-between pt-4">
              <span className="font-mono text-sm">{h.hours}h · {pts(h.estimatedPoints)} pts</span>
              {h.status === "open" ? (
                h.askedByYou ? (
                  <span className="text-xs text-muted">Waiting for a helper</span>
                ) : (
                  me.role !== "observer" && <button onClick={() => act(() => api.takeHelp(h.id))} className="btn-lime py-1.5">I&apos;ll help</button>
                )
              ) : h.askedByYou ? (
                <button onClick={() => act(() => api.finishHelp(h.id))} className="btn-dark py-1.5">
                  Mark done · credit {h.helper?.name.split(" ")[0]}
                </button>
              ) : (
                <span className="text-xs text-muted">{h.helpingYou ? "You're helping" : `${h.helper?.name} is helping`}</span>
              )}
            </div>
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="help requests" />
      <Modal open={open} onClose={() => setOpen(false)} title="Ask for help">
        <form onSubmit={ask} className="space-y-4">
          <Field label="Startup">
            <select name="project" className="input">
              {me.myProjects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="What do you need?"><input name="title" required maxLength={200} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Skill">
              <select name="skill" className="input">
                {ALL_SKILLS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Hours">
              <input name="hours" type="number" min={0.5} max={10} step={0.5} defaultValue={2} required className="input" />
            </Field>
          </div>
          <p className="text-xs text-muted">The helper earns points for these hours once you mark it done, even if they&apos;re not on your team.</p>
          <button className="btn-dark w-full">Post request</button>
        </form>
      </Modal>
    </>
  );
}
