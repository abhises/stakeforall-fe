"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useState, type ReactNode } from "react";
import { Drawer, MobileBar, useLoginRedirect } from "@/components/app/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { Avatar, ErrorBox, Loading } from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";

type Counts = { applications: number; proofs: number; expenses: number; hours: number };
const CountsContext = createContext<{ counts: Counts | null; reload: () => void }>({ counts: null, reload: () => undefined });

/** Admin pages call this after an action so the sidebar badges stay right. */
export const useAdminCounts = () => useContext(CountsContext);

const NAV: { href: string; label: string; count?: keyof Counts }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/applications", label: "Applications", count: "applications" },
  { href: "/admin/proofs", label: "Milestone proofs", count: "proofs" },
  { href: "/admin/expenses", label: "Expense claims", count: "expenses" },
  { href: "/admin/hours", label: "Hours", count: "hours" },
  { href: "/admin/startups", label: "Startups" },
  { href: "/admin/blog", label: "Blog" },
  /** The same Learning center members see; admins can delete any post from its post page. */
  { href: "/learning", label: "Learning center" },
  { href: "/admin/texts", label: "Site texts" },
  { href: "/admin/roles", label: "Roles & permissions" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { session, error, refresh } = useAuth();
  useLoginRedirect();
  const isAdmin = session?.role === "admin";
  const fetcher = useCallback(() => (isAdmin ? api.adminCounts() : Promise.resolve(null)), [isAdmin]);
  const { data: counts, reload } = useResource(fetcher);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <CountsContext.Provider value={{ counts, reload: () => void reload() }}>
      <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
        <MobileBar dark onMenu={() => setMenuOpen(true)} logo={<AdminLogo />} />
        <Suspense fallback={<aside className="hidden w-64 shrink-0 bg-ink lg:block" />}>
          <Drawer open={menuOpen} onClose={() => setMenuOpen(false)}>
            <AdminSidebar counts={counts} />
          </Drawer>
        </Suspense>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-6 lg:px-10">
          {error && session === undefined ? (
            <ErrorBox error={error} onRetry={() => void refresh()} />
          ) : session && !isAdmin ? (
            <div className="mx-auto max-w-md py-20 text-center">
              <p className="text-xl font-bold">The admin area is for admins.</p>
              <Link href="/members" className="btn-dark mt-4">Back to the member area</Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </CountsContext.Provider>
  );
}

/** Admin pages render once the admin session has loaded. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return session?.role === "admin" ? <>{children}</> : <Loading fullPage />;
}

function AdminSidebar({ counts }: { counts: Counts | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout } = useAuth();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="flex h-full w-full flex-col bg-ink px-3 py-5 text-white lg:h-screen">
      <div className="flex items-center justify-between pr-1 pl-3">
        <AdminLogo />
        <NotificationBell dark className="hidden lg:flex" />
      </div>
      <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
        {NAV.map((n) => {
          const count = n.count ? counts?.[n.count] : 0;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active(n.href) ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
              }`}
            >
              {n.label}
              {count ? <span className="rounded bg-lime px-1.5 font-mono text-[10px] leading-4 text-ink">{count}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-2 border-t border-white/10 pt-4">
        <Link href="/members" className="block rounded-lg py-2 text-center text-sm font-semibold ring-1 ring-white/25 hover:bg-white/10">
          Go to member area
        </Link>
        <Link href="/partner" className="block py-1.5 text-center text-sm text-white/65 hover:text-white">
          Preview partner portal
        </Link>
        {session && (
          <div className="flex items-center gap-3 px-1 pt-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-lime text-xs font-semibold text-ink">{session.initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{session.name}</p>
              <p className="text-xs text-white/50">{session.roleLabel}</p>
            </div>
            <button onClick={() => logout().then(() => router.replace("/login"))} className="text-xs text-white/60 underline hover:text-white">
              Log out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function AdminLogo() {
  return (
    <span className="flex items-center gap-2">
      <Link href="/admin" className="text-lg font-bold tracking-tight">stakeforall</Link>
      <span className="rounded bg-lime px-1.5 font-mono text-[10px] leading-4 text-ink">ADMIN</span>
    </span>
  );
}

/** Small helper for admin tables. */
export function AdminAvatar({ initials }: { initials: string }) {
  return <Avatar initials={initials} size="sm" />;
}
