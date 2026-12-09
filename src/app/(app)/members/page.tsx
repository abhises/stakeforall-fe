"use client";

import { languageLabel } from "@/components/app/LanguagesField";
import Link from "next/link";
import { Authed } from "@/components/app/AppShell";
import { useCallback, useState } from "react";
import { useAuth, useSession } from "@/components/AuthProvider";
import { Avatar, Empty, ErrorBox, Loading, PageHeader, Tabs } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { pts } from "@/lib/format";
import { usePaged, useQueryParam, useResource } from "@/lib/hooks";
import type { MemberCard } from "@/lib/types";

type Tab = "directory" | "gaps" | "availability";

export default function Page() {
  return (
    <Authed>
      <MembersPage />
    </Authed>
  );
}

function MembersPage() {
  const [tab, setTab] = useQueryParam("tab", "directory");
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="Member directory" title="Members" />
      <Tabs<Tab>
        tabs={[
          { id: "directory", label: "Directory" },
          { id: "gaps", label: "Skill gaps" },
          { id: "availability", label: "Availability" },
        ]}
        value={tab as Tab}
        onChange={setTab}
      />
      <div className="mt-6">
        {tab === "gaps" ? <SkillGaps /> : tab === "availability" ? <Availability /> : <Directory />}
      </div>
    </div>
  );
}

function Directory() {
  const [q, setQ] = useState("");
  const [skill, setSkill] = useState("");
  const [language, setLanguage] = useState("");
  const [status, setStatus] = useState<"current" | "alumni">("current");
  const [open, setOpen] = useState(false);
  const filters = useResource(api.memberFilters);
  const fetcher = useCallback(
    (offset: number, limit: number) =>
      api.memberDirectory(
        { q: q.trim() || undefined, skill: skill || undefined, language: language || undefined, status, open: open ? "true" : undefined },
        offset,
        limit,
      ),
    [q, skill, language, status, open],
  );
  const { data, error, reload, loader, total, extra } = usePaged(fetcher, 12);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or skill" className="input w-full bg-white sm:w-64" aria-label="Search members" />
        <select value={skill} onChange={(e) => setSkill(e.target.value)} className="input min-w-0 flex-1 bg-white sm:w-48 sm:flex-none" aria-label="Skill">
          <option value="">All skills</option>
          {filters.data?.skills.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input min-w-0 flex-1 bg-white sm:w-44 sm:flex-none" aria-label="Language">
          <option value="">All languages</option>
          {filters.data?.languages.map((l) => <option key={l}>{l}</option>)}
        </select>
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-line">
          {(["current", "alumni"] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${status === s ? "bg-ink text-white" : "text-muted"}`}>
              {s === "current" ? "Current members" : "Alumni"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-line">
          <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="accent-ink" />
          Open to new projects
        </label>
        {data && (
          <span className="ml-auto font-mono text-xs text-muted">
            {total} OF {extra?.overall ?? total}
          </span>
        )}
      </div>
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data && data.length === 0 && <Empty>No members match these filters.</Empty>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data?.map((m) => <MemberTile key={m.id} m={m} />)}
      </div>
      <LoadMore {...loader} noun="members" />
    </>
  );
}

function MemberTile({ m }: { m: MemberCard }) {
  return (
    <article className="card relative flex flex-col p-5 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3">
        <Avatar initials={m.initials} src={m.avatarUrl} size="lg" dark={m.role === "admin"} />
        <div className="min-w-0">
          <h3 className="truncate font-bold">
            <Link href={`/members/${m.id}`} className="after:absolute after:inset-0">{m.name}</Link>
          </h3>
          <p className="truncate text-xs text-muted">
            {m.headline}
            {m.leadOn.length > 0 && `, lead on ${m.leadOn.join(", ")}`}
          </p>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {m.skills.slice(0, 3).map((s) => (
          <li key={s.skill} className="chip">{s.skill}</li>
        ))}
        {m.skills.length === 0 && <li className="text-xs text-muted">No skills listed</li>}
      </ul>
      <p className="mt-3 text-xs text-muted">{m.languages.map((l) => languageLabel(l, m.languageLevels)).join(" · ")}</p>
      <div className="mt-auto flex items-end justify-between border-t border-line pt-3 mt-4">
        <div className="text-xs">
          <p className="flex items-center gap-1.5 font-medium">
            <span className={`size-2 rounded-full ${m.freeHours > 0 ? "bg-lime-deep" : "bg-line"}`} aria-hidden />
            {m.freeHours} h free
          </p>
          <p className="mt-0.5 text-muted">
            {m.roleLabel} · {m.startupCount} {m.startupCount === 1 ? "startup" : "startups"}
          </p>
        </div>
        <p className="font-mono text-sm font-semibold">{pts(Math.round(m.lifetimePoints))} <span className="text-xs font-normal text-muted">pts</span></p>
      </div>
    </article>
  );
}

function SkillGaps() {
  const { data, error, reload } = useResource(api.skillGaps);
  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;
  return (
    <section className="card overflow-hidden">
      <p className="px-5 pt-5 pb-3 text-sm text-muted">
        Skills that open pitches ask for, compared with members who have them and their free hours this week.
      </p>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead>
          <tr>
            <th className="th">Skill</th>
            <th className="th">Wanted by</th>
            <th className="th text-right">Members</th>
            <th className="th text-right">Free hours</th>
            <th className="th">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map((g) => (
            <tr key={g.skill}>
              <td className="td font-semibold">{g.skill}</td>
              <td className="td text-muted">{g.wantedBy.join(", ")}</td>
              <td className="td text-right font-mono">{g.members}</td>
              <td className="td text-right font-mono">{g.freeHours}h</td>
              <td className="td">
                {g.gap > 0 ? (
                  <span className="rounded-md bg-alert px-2 py-0.5 text-xs font-semibold text-alert-ink">▲ Short</span>
                ) : (
                  <span className="rounded-md bg-lime-soft px-2 py-0.5 text-xs font-semibold">✓ Covered</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}

function Availability() {
  const me = useSession();
  const { refresh } = useAuth();
  const { data, error, reload } = useResource(api.availability);
  const [hours, setHours] = useState(me.freeHours);
  const [saved, setSaved] = useState(false);

  async function save() {
    await api.updateMe({ freeHours: hours });
    setSaved(true);
    await Promise.all([reload(), refresh()]);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <section className="card overflow-hidden">
        {error && <ErrorBox error={error} onRetry={() => void reload()} />}
        {!data && !error && <Loading />}
        {data && (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th">Member</th>
                <th className="th">Top skill</th>
                <th className="th text-right">Startups</th>
                <th className="th w-1/3">Free hours this week</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id}>
                  <td className="td">
                    <span className="flex items-center gap-2">
                      <Avatar initials={m.initials} src={m.avatarUrl} size="sm" /> {m.name}
                    </span>
                  </td>
                  <td className="td text-muted">{m.skills[0]?.skill ?? "–"}</td>
                  <td className="td text-right font-mono">{m.startupCount}</td>
                  <td className="td">
                    <span className="flex items-center gap-2">
                      <span className="h-2 flex-1 rounded-full bg-paper">
                        <span className="block h-2 rounded-full bg-ink" style={{ width: `${Math.min(100, (m.freeHours / 10) * 100)}%` }} />
                      </span>
                      <span className="w-8 text-right font-mono text-xs">{m.freeHours}h</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
      <aside className="card self-start p-5">
        <p className="eyebrow">Your availability</p>
        <p className="mt-2 text-sm text-muted">How many hours could you give a new startup or a help request this week?</p>
        <div className="mt-4 flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={60}
            value={hours}
            onChange={(e) => {
              setHours(Number(e.target.value));
              setSaved(false);
            }}
            className="input w-24"
            aria-label="Free hours this week"
          />
          <span className="text-sm text-muted">hours</span>
          <button onClick={() => void save()} className="btn-dark ml-auto">Save</button>
        </div>
        {saved && <p className="mt-2 text-xs text-lime-deep">Saved.</p>}
      </aside>
    </div>
  );
}
