"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { Loading, Spinner } from "@/components/ui";
import { useNotifications } from "./NotificationsProvider";

/** Bell with the unread count. Renders nothing outside a logged-in session. */
export function NotificationBell({ dark, className = "" }: { dark?: boolean; className?: string }) {
  const n = useNotifications();
  if (!n) return null;
  const count = n.unread > 99 ? "99+" : String(n.unread);
  return (
    <button
      type="button"
      data-notification-bell
      onClick={n.toggle}
      aria-haspopup="dialog"
      aria-expanded={n.open}
      aria-label={n.unread ? `Notifications, ${n.unread} unread` : "Notifications"}
      title="Notifications"
      className={`relative flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
        dark ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-muted hover:bg-paper hover:text-ink"
      } ${n.open ? (dark ? "bg-white/10 text-white" : "bg-paper text-ink") : ""} ${className}`}
    >
      <BellIcon />
      {n.unread > 0 && (
        <span
          aria-hidden
          className={`absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-mono text-[10px] leading-none font-semibold ${
            dark ? "bg-lime text-ink ring-2 ring-ink" : "bg-alert-ink text-white ring-2 ring-white"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10.3 20a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

const KIND_GLYPH: Record<NotificationKind, string> = {
  hours: "h",
  expense: "€",
  task: "✓",
  kudos: "★",
  help: "+",
  pitch: "◆",
  startup: "▲",
  application: "@",
  milestone: "⚑",
  tool: "⚙",
  review: "☆",
  account: "●",
};

function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * "Now" that moves on every minute while shown, so "2 min ago" stays right.
 * It is 0 until the first effect runs: the clock is only read in the browser, never while rendering,
 * since this component is part of the root layout that Next.js prerenders.
 */
function useNow(active: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/** The dropdown list. Rendered once, near the root; any bell opens it. */
export function NotificationPanel() {
  const n = useNotifications();
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const open = !!n?.open;
  const setOpen = n?.setOpen;
  const now = useNow(open);

  // Close on Escape or a click outside the panel (clicks on a bell toggle it themselves).
  useEffect(() => {
    if (!open || !setOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (panel.current?.contains(t) || t.closest("[data-notification-bell]")) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, setOpen]);

  if (!n || !n.open) return null;
  const shown = filter === "unread" ? n.items.filter((i) => !i.read) : n.items;

  const openItem = (item: AppNotification) => {
    if (!item.read) void n.markRead(item.id);
    if (item.href) {
      n.setOpen(false);
      router.push(item.href);
    }
  };

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label="Notifications"
      tabIndex={-1}
      className="fixed inset-x-2 top-16 z-[60] flex max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-2xl bg-white text-ink shadow-2xl ring-1 ring-line outline-none sm:inset-x-auto sm:right-4 sm:w-[400px] lg:top-4 lg:right-auto lg:left-[17rem]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">Notifications</h2>
          {n.unread > 0 && <span className="rounded-full bg-ink px-2 font-mono text-[10px] leading-5 text-lime">{n.unread} NEW</span>}
          <span
            className={`size-1.5 rounded-full ${n.connected ? "bg-lime-deep" : "bg-muted/50"}`}
            title={n.connected ? "Live: new notifications arrive instantly" : "Reconnecting…"}
            aria-label={n.connected ? "Live" : "Reconnecting"}
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => n.setSound(!n.sound)}
            aria-pressed={n.sound}
            title={n.sound ? "Sound on: click to mute" : "Sound off: click to turn on"}
            aria-label={n.sound ? "Mute notification sound" : "Turn on notification sound"}
            className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink"
          >
            <SpeakerIcon on={n.sound} />
          </button>
          <button
            type="button"
            onClick={() => n.setOpen(false)}
            aria-label="Close notifications"
            className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-paper hover:text-ink"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-2">
        <div className="flex gap-1" role="tablist">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${filter === f ? "bg-ink text-white" : "text-muted hover:bg-paper hover:text-ink"}`}
            >
              {f === "all" ? "All" : `Unread${n.unread ? ` · ${n.unread}` : ""}`}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void n.markAllRead()}
          disabled={n.unread === 0}
          className="text-xs font-semibold text-ink underline-offset-4 hover:underline disabled:cursor-default disabled:text-muted disabled:no-underline"
        >
          Mark all as read
        </button>
      </div>

      {n.error && <p className="mx-4 mb-2 rounded-lg bg-alert px-3 py-2 text-xs text-alert-ink">{n.error}</p>}

      <ul className="flex-1 divide-y divide-line overflow-y-auto border-t border-line">
        {!n.loaded && (
          <li>
            <Loading />
          </li>
        )}
        {n.loaded && shown.length === 0 && (
          <li className="px-4 py-12 text-center text-sm text-muted">
            {filter === "unread" ? "You're all caught up." : "No notifications yet. They'll show up here as things happen."}
          </li>
        )}
        {shown.map((item) => (
          <li key={item.id} className={`group relative flex gap-3 px-4 py-3 transition-colors hover:bg-paper ${item.read ? "" : "bg-lime/10"}`}>
            <span className="relative mt-0.5 shrink-0">
              {item.actor ? (
                <span className="flex size-9 items-center justify-center rounded-full bg-ink text-xs font-semibold text-lime">{item.actor.initials}</span>
              ) : (
                <span className="flex size-9 items-center justify-center rounded-full bg-paper text-sm font-semibold ring-1 ring-line">{KIND_GLYPH[item.kind]}</span>
              )}
              {item.actor && (
                <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-white text-[9px] font-bold ring-1 ring-line" aria-hidden>
                  {KIND_GLYPH[item.kind]}
                </span>
              )}
            </span>
            <button type="button" onClick={() => openItem(item)} className="min-w-0 flex-1 text-left">
              <span className={`block text-sm leading-snug ${item.read ? "text-ink/80" : "font-semibold"}`}>{item.title}</span>
              {item.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{item.body}</span>}
              <time dateTime={item.createdAt} className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                {now ? timeAgo(item.createdAt, now) : "\u00a0"}
              </time>
            </button>
            <span className="flex shrink-0 flex-col items-end gap-1">
              {!item.read && <span className="mt-1.5 size-2 rounded-full bg-alert-ink" aria-label="Unread" />}
              <span className="flex gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => void n.markRead(item.id, !item.read)}
                  title={item.read ? "Mark as unread" : "Mark as read"}
                  aria-label={item.read ? "Mark as unread" : "Mark as read"}
                  className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-white hover:text-ink"
                >
                  {item.read ? (
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4 12.5 9 17.5 20 6.5" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void n.remove(item.id)}
                  title="Remove"
                  aria-label="Remove notification"
                  className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-white hover:text-alert-ink"
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </span>
            </span>
          </li>
        ))}
        {n.hasMore && filter === "all" && (
          <li className="p-3 text-center">
            <button type="button" onClick={() => void n.loadMore()} disabled={n.loadingMore} className="btn-line w-full py-2 text-xs">
              {n.loadingMore ? (
                <>
                  <Spinner size="sm" /> Loading…
                </>
              ) : (
                "Show older"
              )}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 6 6M22 9l-6 6" />}
    </svg>
  );
}

/** A small card in the corner when a notification arrives live. */
export function NotificationToast() {
  const n = useNotifications();
  const router = useRouter();
  if (!n?.toast || n.open) return null;
  const t = n.toast;
  return (
    <div role="status" aria-live="polite" className="fixed right-4 bottom-4 left-4 z-[60] sm:left-auto sm:w-[360px]">
      <div className="flex gap-3 rounded-2xl bg-ink p-4 text-white shadow-2xl ring-1 ring-white/10">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime text-xs font-semibold text-ink">
          {t.actor?.initials ?? KIND_GLYPH[t.kind]}
        </span>
        <button
          type="button"
          onClick={() => {
            n.dismissToast();
            void n.markRead(t.id);
            if (t.href) router.push(t.href);
            else n.setOpen(true);
          }}
          className="min-w-0 flex-1 text-left"
        >
          <span className="block text-sm font-semibold">{t.title}</span>
          {t.body && <span className="mt-0.5 line-clamp-2 block text-xs text-white/65">{t.body}</span>}
        </button>
        <button type="button" onClick={n.dismissToast} aria-label="Dismiss" className="self-start text-white/50 hover:text-white">
          ✕
        </button>
      </div>
    </div>
  );
}
