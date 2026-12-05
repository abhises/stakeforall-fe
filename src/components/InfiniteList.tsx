"use client";

import { useEffect, useRef, type RefObject } from "react";
import { Spinner } from "@/components/ui";

/**
 * Put after a list. When it scrolls into view (or close to it) it asks for the next batch,
 * showing a spinner while there is more, and a quiet "all shown" line at the end.
 * Pass `root` when the list scrolls inside its own box rather than the page.
 */
export function LoadMore({
  hasMore,
  more,
  shown,
  total,
  noun = "items",
  root,
  loading,
  className = "",
}: {
  hasMore: boolean;
  more: () => void | Promise<void>;
  shown: number;
  /** Omit when the total isn't known (server paging). */
  total?: number;
  noun?: string;
  root?: RefObject<HTMLElement | null>;
  loading?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const moreRef = useRef(more);
  useEffect(() => {
    moreRef.current = more;
  });

  // Re-observe after each batch: if the sentinel is still on screen (short items, tall window), it loads again.
  useEffect(() => {
    const el = ref.current;
    if (!hasMore || loading || !el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void moreRef.current();
      },
      { root: root?.current ?? null, rootMargin: "0px 0px 400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, shown, root]);

  if (!hasMore && (total ?? shown) <= 0) return null;
  return (
    <div ref={ref} role="status" aria-live="polite" className={`flex items-center justify-center gap-2 py-5 ${className}`}>
      {hasMore ? (
        <>
          <Spinner size="sm" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Loading more{total !== undefined ? ` · ${shown} of ${total}` : ""}
          </span>
        </>
      ) : (
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted/80">
          {total !== undefined ? `All ${total} ${noun} shown` : `That's everything`}
        </span>
      )}
    </div>
  );
}
