"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ErrorBox, PasswordInput } from "@/components/ui";
import { api } from "@/lib/api";
import { useQueryParam, useResource } from "@/lib/hooks";
import type { Session } from "@/lib/types";

/** Where to go after login: the page you came from, else your first startup. */
function homeFor(s: Session, next: string) {
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  if (s.role === "observer") return "/partner";
  return s.myProjects[0] ? `/projects/${s.myProjects[0].slug}` : "/pitches";
}

export function LoginForm() {
  const router = useRouter();
  const { session, setSession } = useAuth();
  const [next] = useQueryParam("next", "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);

  // Already logged in: skip the form.
  useEffect(() => {
    if (session) router.replace(homeFor(session, next));
  }, [session, next, router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const s = await api.login(String(form.get("email")), String(form.get("password")), form.get("remember") === "on");
      setSession(s);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 sm:mt-8">
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
      </label>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium">
          <label htmlFor="password">Password</label>
          <button type="button" onClick={() => setForgot((f) => !f)} className="font-normal text-muted hover:text-ink">
            Forgot password?
          </button>
        </div>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </div>
      {forgot && (
        <p className="rounded-xl bg-paper px-4 py-3 text-sm text-muted">
          Ask an admin in the members chat to reset it. They&apos;ll send you a new temporary password.
        </p>
      )}
      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
        <input name="remember" type="checkbox" defaultChecked className="size-4 accent-ink" />
        Keep me signed in
      </label>
      {error && <ErrorBox error={error} />}
      <button disabled={busy} className="btn-dark w-full py-3">
        {busy ? "Logging in…" : "Log in"}
      </button>
      <p className="pt-2 text-center text-sm text-muted">
        Not a member yet?{" "}
        <Link href="/#join" className="font-semibold text-ink underline underline-offset-4">
          Join Stakeforall
        </Link>
      </p>
    </form>
  );
}

export function PlatformStats() {
  const { data } = useResource(api.stats);
  const stats = [
    ["Startups", data?.startups],
    ["In sprint", data?.inSprint],
    ["Companies", data?.companies],
  ] as const;
  return (
    <div className="mt-8 rounded-2xl bg-ink-2 p-6 ring-1 xl:mt-10 ring-white/10">
      <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Platform this sprint</p>
      <div className="mt-4 grid grid-cols-12 gap-1.5" aria-hidden>
        {Array.from({ length: 36 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-full ${i % 7 === 0 ? "bg-lime" : i % 3 === 0 ? "bg-white/30" : "bg-white/10"}`} />
        ))}
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-white/55">{label}</dt>
            <dd className="font-mono text-3xl font-semibold text-lime">{value ?? "–"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
