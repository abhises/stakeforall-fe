"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading, Logo } from "@/components/ui";
import { STAGES } from "@/lib/format";
import type { Session } from "@/lib/types";

/** Sends logged-out visitors to the login page, then back here. */
export function useLoginRedirect() {
  const { session } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (session === null) {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }, [session, router]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { session, error, refresh } = useAuth();
  useLoginRedirect();

  return (
    <div className="flex min-h-screen bg-paper">
      {session ? (
        <Suspense fallback={<aside className="w-64 shrink-0 bg-white" />}>
          <Sidebar session={session} />
        </Suspense>
      ) : (
        <aside className="w-64 shrink-0 border-r border-line bg-white" />
      )}
      <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10">
        {error && session === undefined ? <ErrorBox error={error} onRetry={() => void refresh()} /> : children}
      </main>
    </div>
  );
}

/** Pages render their content only once the session has loaded. */
export function Authed({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return session ? <>{children}</> : <Loading />;
}

const NAV = [
  { href: "/members", label: "Members" },
  { href: "/wallet", label: "Wallet" },
  { href: "/pitches", label: "Pitch board" },
  { href: "/community", label: "Community" },
  { href: "/events", label: "Events" },
  { href: "/search", label: "Search" },
];

function Sidebar({ session }: { session: Session }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const itemClass = (on: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      on ? "bg-paper text-ink" : "text-muted hover:bg-paper hover:text-ink"
    }`;

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-line bg-white px-3 py-5">
      <div className="px-3">
        <Logo href="/" />
      </div>

      <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
        <button onClick={() => setProjectsOpen((o) => !o)} className={`${itemClass(pathname.startsWith("/projects"))} w-full`}>
          <span className="flex-1 text-left">Projects</span>
          <span className={`text-xs transition-transform ${projectsOpen ? "rotate-90" : ""}`} aria-hidden>
            ›
          </span>
        </button>
        {projectsOpen && (
          <div className="pb-2 pl-3">
            <p className="px-3 pt-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              Projects I work on · {session.myProjects.length}/{session.maxStartups}
            </p>
            {session.myProjects.map((p) => {
              const on = pathname === `/projects/${p.slug}`;
              return (
                <Link key={p.slug} href={`/projects/${p.slug}`} className={itemClass(on)}>
                  <span className="flex size-6 items-center justify-center rounded-md bg-ink text-[11px] font-bold text-white">
                    {p.name[0]}
                  </span>
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className={`size-2 rounded-full ${STAGES[p.stage].dot}`} title={STAGES[p.stage].label} />
                </Link>
              );
            })}
            <Link href="/projects" className={`${itemClass(pathname === "/projects")} text-xs`}>
              Show all projects
            </Link>
          </div>
        )}
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={itemClass(active(n.href))}>
            {n.label}
          </Link>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line pt-4">
        {session.role === "observer" && (
          <Link href="/partner" className="flex items-center justify-between rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-3">
            Partner portal
            <span className="rounded-full bg-lime px-2 font-mono text-[10px] leading-5 text-ink">REPORT</span>
          </Link>
        )}
        {session.role === "admin" && (
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-3"
          >
            Admin area
            {session.pendingApplications > 0 && (
              <span className="rounded-full bg-lime px-2 font-mono text-[10px] leading-5 text-ink">
                {session.pendingApplications} NEW
              </span>
            )}
          </Link>
        )}
        <div className="flex items-center gap-3 px-1">
          <Avatar initials={session.initials} dark />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{session.name}</p>
            <p className="truncate text-xs text-muted">{session.roleLabel}</p>
          </div>
          <button
            onClick={() => logout().then(() => router.replace("/login"))}
            className="text-xs font-medium text-muted hover:text-ink"
          >
            Log out
          </button>
        </div>
      </div>
    </aside>
  );
}
