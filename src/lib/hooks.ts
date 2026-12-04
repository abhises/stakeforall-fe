"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/**
 * Load data on mount and whenever `fetcher` changes; `reload` refetches after a mutation.
 * `fetcher` must be stable (wrap it in useCallback if it closes over props or state).
 */
export function useResource<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(
    () =>
      fetcher().then(
        (value) => {
          setData(value);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [fetcher],
  );

  useEffect(() => {
    let alive = true;
    fetcher().then(
      (value) => {
        if (!alive) return;
        setData(value);
        setError(null);
      },
      (e: Error) => alive && setError(e.message),
    );
    return () => {
      alive = false;
    };
  }, [fetcher]);

  return { data, setData, error, reload };
}

// ---------- URL query parameter as state (no Suspense needed) ----------

const urlListeners = new Set<() => void>();
const subscribeUrl = (cb: () => void) => {
  urlListeners.add(cb);
  window.addEventListener("popstate", cb);
  return () => {
    urlListeners.delete(cb);
    window.removeEventListener("popstate", cb);
  };
};

export function useQueryParam(name: string, fallback: string) {
  const value = useSyncExternalStore(
    subscribeUrl,
    () => new URLSearchParams(window.location.search).get(name) ?? fallback,
    () => fallback,
  );
  const set = useCallback(
    (next: string) => {
      const url = new URL(window.location.href);
      if (next === fallback) url.searchParams.delete(name);
      else url.searchParams.set(name, next);
      window.history.replaceState(window.history.state, "", url);
      urlListeners.forEach((l) => l());
    },
    [name, fallback],
  );
  return [value, set] as const;
}

/** The current time, refreshed every minute. Null during server render, so output stays deterministic. */
const subscribeMinute = (cb: () => void) => {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
};
let minuteSnapshot = 0;
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribeMinute,
    () => {
      const t = Math.floor(Date.now() / 60_000) * 60_000;
      if (t !== minuteSnapshot) minuteSnapshot = t;
      return minuteSnapshot;
    },
    () => null,
  );
}
