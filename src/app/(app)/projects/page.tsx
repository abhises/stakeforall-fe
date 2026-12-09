"use client";

import { Authed } from "@/components/app/AppShell";
import Link from "next/link";
import { ErrorBox, Loading, PageHeader, StageBadge } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { usePaged } from "@/lib/hooks";

export default function Page() {
  return (
    <Authed>
      <ProjectsPage />
    </Authed>
  );
}

function ProjectsPage() {
  const { data, error, reload, loader } = usePaged(api.projects, 12);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Startups" title="All projects" actions={<Link href="/pitches" className="btn-dark">Pitch board</Link>} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((p) => (
          <Link key={p.slug} href={`/projects/${p.slug}`} className="card p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-lg font-bold text-lime">{p.name[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{p.name}</p>
                <p className="font-mono text-[11px] text-muted">{p.teamSize} PEOPLE{p.onTeam ? " · YOU'RE ON IT" : ""}</p>
              </div>
              <StageBadge stage={p.stage} />
            </div>
            <p className="mt-3 text-sm text-muted">{p.tagline}</p>
          </Link>
        ))}
      </div>
      <LoadMore {...loader} noun="startups" />
    </div>
  );
}
