"use client";

import { languageLabel } from "@/components/app/LanguagesField";
import Link from "next/link";
import { useCallback } from "react";
import { useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { longDate, pts } from "@/lib/format";
import { useResource } from "@/lib/hooks";

export function MemberProfile({ id }: { id: string }) {
  const me = useSession();
  const { data: m, error, reload } = useResource(useCallback(() => api.member(id), [id]));
  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!m) return <Loading />;
  const isMe = m.id === me.id;

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-5 font-mono text-xs text-muted">
        <Link href="/members" className="hover:text-ink">Members</Link> / <span className="text-ink">{m.name}</span>
      </p>

      <section className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar initials={m.initials} src={m.avatarUrl} size="xl" dark title={m.name} />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold">{m.name}</h1>
          {m.headline && <p className="mt-1 text-muted">{m.headline}</p>}
          <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">
            {m.roleLabel} · member since {longDate(m.joinedAt)}
          </p>
        </div>
        {isMe && <Link href="/profile" className="btn-dark">Edit profile</Link>}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_240px]">
        <section className="card p-6">
          <p className="eyebrow">About</p>
          {m.bio ? (
            <p className="mt-2 whitespace-pre-line">{m.bio}</p>
          ) : (
            <p className="mt-2 text-sm text-muted">{isMe ? "You haven't written anything yet." : `${m.name.split(" ")[0]} hasn't written anything yet.`}</p>
          )}
          <p className="eyebrow mt-6">Skills</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {m.skills.map((s) => <li key={s.skill} className="chip">{s.skill}</li>)}
            {m.skills.length === 0 && <li className="text-sm text-muted">No skills listed</li>}
          </ul>
          {m.languages.length > 0 && (
            <>
              <p className="eyebrow mt-6">Languages</p>
              <p className="mt-2 text-sm">{m.languages.map((l) => languageLabel(l, m.languageLevels)).join(" · ")}</p>
            </>
          )}
        </section>

        <aside className="space-y-4">
          <div className="card p-5">
            <p className="eyebrow">Lifetime points</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{pts(m.lifetimePoints)}</p>
            <p className="mt-1 text-xs text-muted">1 point for every approved hour</p>
          </div>
          <div className="card p-5">
            <p className="eyebrow">Works on · {m.startupCount}/{m.maxStartups}</p>
            <ul className="mt-2 space-y-1.5">
              {m.startups.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects/${p.slug}`} className="text-sm font-medium hover:underline">{p.name}</Link>
                </li>
              ))}
              {m.startups.length === 0 && <li className="text-sm text-muted">No projects right now</li>}
            </ul>
            <p className="mt-3 text-xs text-muted">{m.freeHours} h a week free</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
