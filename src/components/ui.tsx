"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { API_URL } from "@/lib/api";
import { STAGES } from "@/lib/format";
import type { Stage } from "@/lib/types";

export function Logo({ dark, href = "/" }: { dark?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center text-lg font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}
    >
      stakeforall
    </Link>
  );
}

/** Full URL of a member picture from the API's avatarUrl path. */
export const avatarSrc = (path: string | null | undefined) => (path ? `${API_URL}${path}` : null);

export function Avatar({
  initials,
  src,
  size = "md",
  dark,
  title,
}: {
  initials: string;
  /** The member's avatarUrl from the API; initials show when there is none. */
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  dark?: boolean;
  title?: string;
}) {
  const sizes = { sm: "size-7 text-[10px]", md: "size-9 text-xs", lg: "size-12 text-base", xl: "size-24 text-2xl" };
  const url = avatarSrc(src);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- served by our API with the session cookie
    return <img src={url} alt={title ?? ""} title={title} className={`shrink-0 rounded-full object-cover ${sizes[size]}`} />;
  }
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[size]} ${
        dark ? "bg-ink text-lime" : "bg-paper text-ink ring-1 ring-line"
      }`}
    >
      {initials}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  const s = STAGES[stage];
  return <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
            value === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {t.label}
          {t.count ? (
            <span className="rounded-full bg-ink px-1.5 font-mono text-[10px] leading-4 text-lime">{t.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function Pills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            value === o.id ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:bg-paper"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ eyebrow, title, actions }: { eyebrow: string; title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A spinning ring (Tailwind's animate-spin). Decorative: wrap it in something with role="status" for screen readers. */
export function Spinner({ size = "md", dark }: { size?: "sm" | "md" | "lg"; dark?: boolean }) {
  const sizes = { sm: "size-4 border-2", md: "size-8 border-[3px]", lg: "size-12 border-4" };
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full motion-reduce:animate-[spin_1.5s_linear_infinite] ${sizes[size]} ${
        dark ? "border-white/20 border-t-lime" : "border-line border-t-ink"
      }`}
    />
  );
}

/** Shown while a page or section loads its data. */
export function Loading({ label, fullPage }: { label?: string; fullPage?: boolean }) {
  const t = useT();
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 ${fullPage ? "min-h-[60vh]" : "py-12"}`}>
      <Spinner size={fullPage ? "lg" : "md"} />
      <span className="font-mono text-[11px] uppercase tracking-wider text-muted">{label ?? t("Loading…")}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="rounded-xl bg-alert px-4 py-3 text-sm text-alert-ink">
      {error}
      {onRetry && (
        <button onClick={onRetry} className="ml-3 font-semibold underline">
          {t("Try again")}
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">{children}</p>;
}

/** Segmented progress, e.g. "Interested 3/5". */
export function Segments({ value, total, tone = "bg-ink" }: { value: number; total: number; tone?: string }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${value} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i < value ? tone : "bg-line"}`} />
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Room for a grid, e.g. the image library. */
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${wide ? "max-w-4xl" : "max-w-lg"} rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-ink/50`}
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="text-muted hover:text-ink">
              ✕
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** A labelled input. Pass `error` to show it under the input in place of the hint; give the input aria-invalid too. */
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 flex gap-1 text-xs font-medium text-alert-ink">
          <span aria-hidden>⚠</span>
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}

/** Password field with an eye button that shows or hides what was typed. */
export function PasswordInput({ className = "", ...props }: Omit<ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  const t = useT();
  return (
    <div className="relative">
      <input {...props} type={shown ? "text" : "password"} className={`input pr-11 ${className}`} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? t("Hide password") : t("Show password")}
        aria-pressed={shown}
        title={shown ? t("Hide password") : t("Show password")}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted hover:text-ink focus-visible:text-ink focus-visible:outline-none"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-ink underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
