"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { Session } from "@/lib/types";

interface Auth {
  /** undefined while loading, null when logged out. */
  session: Session | null | undefined;
  error: string | null;
  refresh: () => Promise<void>;
  setSession: (s: Session | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

const loadMe = () =>
  api.me().catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadMe().then(
      (s) => {
        if (!alive) return;
        setSession(s);
        setError(null);
      },
      (e: Error) => alive && setError(e.message),
    );
    return () => {
      alive = false;
    };
  }, []);

  const refresh = useCallback(
    () =>
      loadMe().then(
        (s) => {
          setSession(s);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [],
  );

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
    setSession(null);
  }, []);

  const value = useMemo(() => ({ session, error, refresh, setSession, logout }), [session, error, refresh, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** The logged-in member. Only for pages inside the app shell, which waits for the session. */
export function useSession(): Session {
  const { session } = useAuth();
  if (!session) throw new Error("useSession used outside the logged-in app shell");
  return session;
}
