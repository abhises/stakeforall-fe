"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { NotificationBell } from "@/components/notifications/NotificationBell";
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
  const [menuOpen, setMenuOpen] = useState(false);
  useLoginRedirect();

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      <MobileBar onMenu={() => setMenuOpen(true)} logo={<Logo href="/" />} />
      {session ? (
        <Suspense fallback={<aside className="hidden w-64 shrink-0 bg-white lg:block" />}>
          <Drawer open={menuOpen} onClose={() => setMenuOpen(false)}>
            <Sidebar session={session} />
          </Drawer>
        </Suspense>
      ) : (
        <aside className="hidden w-64 shrink-0 border-r border-line bg-white lg:block" />
      )}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-6 lg:px-10">
        {error && session === undefined ? <ErrorBox error={error} onRetry={() => void refresh()} /> : children}
      </main>
    </div>
  );
}

/** Pages render their content only once the session has loaded. */
export function Authed({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return session ? <>{children}</> : <Loading fullPage />;
}

/** Top bar shown below the lg breakpoint, where the sidebar becomes a drawer. */
export function MobileBar({ onMenu, logo, dark }: { onMenu: () => void; logo: ReactNode; dark?: boolean }) {
  return (
    <header
      className={`sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden ${
        dark ? "bg-ink text-white" : "border-b border-line bg-white"
      }`}
    >
      {logo}
      <span className="flex items-center gap-1">
        <NotificationBell dark={dark} />
        <button
          onClick={onMenu}
          aria-label="Open menu"
          className={`-mr-2 flex size-10 items-center justify-center rounded-lg ${dark ? "hover:bg-white/10" : "hover:bg-paper"}`}
        >
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M3 5h14M3 10h14M3 15h14" />
          </svg>
        </button>
      </span>
    </header>
  );
}

/**
 * Wraps a sidebar: a sticky column on lg screens, a slide-in panel with a backdrop below that.
 * Following any link inside closes it.
 */
export function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden
        className={`fixed inset-0 z-40 bg-ink/50 transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div
        onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-64 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:transition-none ${
          open ? "translate-x-0 shadow-2xl lg:shadow-none" : "-translate-x-full"
        }`}
      >
        {children}
      </div>
    </>
  );
}

const NAV = [
  { href: "/members", label: "Members" },
  { href: "/pitches", label: "Pitch board" },
  { href: "/learning", label: "Learning center" },
  { href: "/help", label: "Help requests" },
  { href: "/profile", label: "My profile" },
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
    <aside className="flex h-full w-full flex-col border-r border-line bg-white px-3 py-5 lg:h-screen">
      <div className="flex items-center justify-between pr-1 pl-3">
        <Logo href="/" />
        <NotificationBell className="hidden lg:flex" />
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
          <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg hover:opacity-80" title="Edit your profile">
            <Avatar initials={session.initials} src={session.avatarUrl} dark />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{session.name}</p>
              <p className="truncate text-xs text-muted">{session.roleLabel} · Edit profile</p>
            </div>
          </Link>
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
