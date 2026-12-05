"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/components/AuthProvider";
import { api, API_URL } from "@/lib/api";
import type { AppNotification } from "@/lib/types";
import { claimChime, playChime, setSoundEnabled, soundEnabled, unlockAudioOnGesture } from "./sound";

interface Notifications {
  items: AppNotification[];
  unread: number;
  /** false until the first page has loaded. */
  loaded: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  error: string | null;
  /** Live connection state, shown in the panel. */
  connected: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  loadMore: () => Promise<void>;
  markRead: (id: string, read?: boolean) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  sound: boolean;
  setSound: (on: boolean) => void;
  /** The newest notification that arrived live, shown as a toast until dismissed. */
  toast: AppNotification | null;
  dismissToast: () => void;
}

const Ctx = createContext<Notifications | null>(null);

/** Works anywhere: outside a logged-in session it returns null. */
export const useNotifications = () => useContext(Ctx);

/** socket.io lives at <API>/socket.io, on the API's origin (same origin in production, :4000 in development). */
function socketTarget() {
  const url = new URL(API_URL, window.location.href);
  return { origin: url.origin, path: `${url.pathname.replace(/\/$/, "")}/socket.io` };
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  // Remount per member, so logging out or switching accounts starts from a clean slate.
  return session ? (
    <Live key={session.id}>{children}</Live>
  ) : (
    <>{children}</>
  );
}

function Live({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [open, setOpen] = useState(false);
  const [sound, setSoundState] = useState(soundEnabled);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const soundRef = useRef(sound);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const loadFirst = useCallback(
    () =>
      api.notifications().then(
        (page) => {
          setItems(page.items);
          setNextCursor(page.nextCursor);
          setUnread(page.unread);
          setLoaded(true);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [],
  );

  // First page, then live updates. On reconnect the first page is fetched again to catch anything missed.
  useEffect(() => {
    void loadFirst();
    const removeUnlock = unlockAudioOnGesture();
    const { origin, path } = socketTarget();
    const socket: Socket = io(origin, { path, withCredentials: true });
    let everConnected = false;

    socket.on("connect", () => {
      setConnected(true);
      if (everConnected) void loadFirst();
      everConnected = true;
    });
    socket.on("disconnect", () => setConnected(false));

    socket.on("notification:new", ({ notification, unread }: { notification: AppNotification; unread: number }) => {
      setItems((list) => (list.some((n) => n.id === notification.id) ? list : [notification, ...list]));
      setUnread(unread);
      setToast(notification);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 6000);
      if (soundRef.current && claimChime(notification.id)) playChime();
    });

    socket.on("notification:sync", ({ ids, change, unread }: { ids: string[] | "all"; change: "read" | "unread" | "deleted"; unread: number }) => {
      setUnread(unread);
      const hit = (id: string) => ids === "all" || ids.includes(id);
      setItems((list) =>
        change === "deleted" ? list.filter((n) => !hit(n.id)) : list.map((n) => (hit(n.id) ? { ...n, read: change === "read" } : n)),
      );
    });

    return () => {
      socket.disconnect();
      removeUnlock();
      clearTimeout(toastTimer.current);
    };
  }, [loadFirst]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await api.notifications(nextCursor);
      setItems((list) => [...list, ...page.items.filter((n) => !list.some((o) => o.id === n.id))]);
      setNextCursor(page.nextCursor);
      setUnread(page.unread);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore]);

  // Changes show at once; the server's answer (and the socket sync) then sets the true count.
  const markRead = useCallback(async (id: string, read = true) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read } : n)));
    try {
      setUnread((await api.markNotificationRead(id, read)).unread);
    } catch (e) {
      setError((e as Error).message);
      setItems((list) => list.map((n) => (n.id === id ? { ...n, read: !read } : n)));
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const before = items;
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try {
      setUnread((await api.markAllNotificationsRead()).unread);
    } catch (e) {
      setError((e as Error).message);
      setItems(before);
    }
  }, [items]);

  const remove = useCallback(async (id: string) => {
    try {
      setUnread((await api.deleteNotification(id)).unread);
      setItems((list) => list.filter((n) => n.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const setSound = useCallback((on: boolean) => {
    setSoundEnabled(on);
    setSoundState(on);
    if (on) playChime(); // a preview, and toggling is a user gesture so it unlocks audio too
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const value = useMemo<Notifications>(
    () => ({
      items,
      unread,
      loaded,
      hasMore: !!nextCursor,
      loadingMore,
      error,
      connected,
      open,
      setOpen,
      toggle: () => setOpen((o) => !o),
      loadMore,
      markRead,
      markAllRead,
      remove,
      sound,
      setSound,
      toast,
      dismissToast,
    }),
    [items, unread, loaded, nextCursor, loadingMore, error, connected, open, loadMore, markRead, markAllRead, remove, sound, setSound, toast, dismissToast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
