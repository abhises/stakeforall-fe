"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { STAGES } from "@/lib/format";
import type { Stage } from "@/lib/types";

export function Logo({ dark, href = "/" }: { dark?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 text-lg font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}
    >
      <span className="size-2.5 rounded-[3px] bg-lime" aria-hidden />
      stakeforall
    </Link>
  );
}

export function Avatar({
  initials,
  size = "md",
  dark,
  title,
}: {
  initials: string;
  size?: "sm" | "md" | "lg";
  dark?: boolean;
  title?: string;
}) {
  const sizes = { sm: "size-7 text-[10px]", md: "size-9 text-xs", lg: "size-12 text-base" };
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
        <h1 className="mt-1 text-3xl font-bold">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p className="py-10 text-center font-mono text-xs uppercase tracking-wider text-muted">{label}</p>;
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl bg-alert px-4 py-3 text-sm text-alert-ink">
      {error}
      {onRetry && (
        <button onClick={onRetry} className="ml-3 font-semibold underline">
          Try again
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
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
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
      className="m-auto w-full max-w-lg rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-ink/50"
    >
      {open && (
        <div className="p-6">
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

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-ink underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
