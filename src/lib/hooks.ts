"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Page } from "./types";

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

// ---------- paged lists ----------

const keyOf = (x: unknown) => {
  const o = x as { id?: unknown; slug?: unknown };
  return String(o?.id ?? o?.slug ?? JSON.stringify(x));
};

/**
 * A list the API sends one page at a time, newest first. The first page loads on mount and whenever
 * `fetchPage` changes (wrap it in useCallback with the filters as dependencies); `more()` appends the next page.
 * `data` is everything loaded so far (null before the first page), `extra` holds the page's other fields
 * (totals, tags…). `reload()` refetches what is already shown, so an action doesn't drop you back to page one.
 */
export function usePaged<T, X extends object = object>(fetchPage: (offset: number, limit: number) => Promise<Page<T> & X>, pageSize = 20) {
  const [items, setItems] = useState<T[] | null>(null);
  const [total, setTotal] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [extra, setExtra] = useState<(Page<T> & X) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  // Each new list (other filters) gets a generation; answers for an older one are dropped.
  const generation = useRef(0);
  const busy = useRef(false);

  const apply = useCallback((page: Page<T> & X, list: T[]) => {
    setItems(list);
    setTotal(page.total);
    setNextOffset(page.nextOffset);
    setExtra(page);
    setError(null);
  }, []);

  useEffect(() => {
    const gen = ++generation.current;
    busy.current = false;
    fetchPage(0, pageSize).then(
      (page) => gen === generation.current && apply(page, page.items),
      (e: Error) => gen === generation.current && setError(e.message),
    );
  }, [fetchPage, pageSize, apply]);

  const more = useCallback(async () => {
    if (nextOffset === null || busy.current) return;
    const gen = generation.current;
    busy.current = true;
    setLoadingMore(true);
    try {
      const page = await fetchPage(nextOffset, pageSize);
      if (gen !== generation.current) return;
      // Something new at the top shifts offsets by one: skip anything already shown.
      setItems((list) => {
        const seen = new Set((list ?? []).map(keyOf));
        return [...(list ?? []), ...page.items.filter((x) => !seen.has(keyOf(x)))];
      });
      setTotal(page.total);
      setNextOffset(page.nextOffset);
      setExtra(page);
    } catch (e) {
      if (gen === generation.current) setError((e as Error).message);
    } finally {
      busy.current = false;
      if (gen === generation.current) setLoadingMore(false);
    }
  }, [fetchPage, nextOffset, pageSize]);

  const shownCount = items?.length ?? 0;
  const reload = useCallback(async () => {
    const gen = generation.current;
    const want = Math.max(pageSize, shownCount);
    try {
      // The API sends at most 100 per request.
      let list: T[] = [];
      let last: (Page<T> & X) | null = null;
      while (list.length < want) {
        const page: Page<T> & X = await fetchPage(list.length, Math.min(100, want - list.length));
        list = [...list, ...page.items];
        last = page;
        if (page.nextOffset === null) break;
      }
      if (gen === generation.current && last) apply(last, list);
    } catch (e) {
      if (gen === generation.current) setError((e as Error).message);
    }
  }, [fetchPage, pageSize, shownCount, apply]);

  return {
    data: items,
    setData: setItems,
    extra,
    total,
    error,
    reload,
    more,
    hasMore: nextOffset !== null,
    loadingMore,
    /** Spread into <LoadMore />. */
    loader: { hasMore: nextOffset !== null, more, shown: shownCount, total, loading: loadingMore },
  };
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
