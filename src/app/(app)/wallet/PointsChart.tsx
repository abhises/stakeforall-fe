"use client";

import { monthName, pts } from "@/lib/format";

/**
 * Points per month, one series. The current month is lime, earlier months grey
 * (both checked for contrast against the dark card). Hover or focus a bar for its value.
 */
export function PointsChart({ months }: { months: { month: string; points: number }[] }) {
  const max = Math.max(1, ...months.map((m) => m.points));
  const last = months.length - 1;
  return (
    <figure>
      <figcaption className="font-mono text-[11px] uppercase tracking-widest text-white/50">Points per month</figcaption>
      <div className="mt-4 flex h-32 items-end gap-2" aria-hidden>
        {months.map((m, i) => (
          <button
            key={m.month}
            type="button"
            tabIndex={-1}
            className="group relative flex h-full flex-1 items-end justify-center outline-none"
          >
            {/* Value label only on the current month; the rest show on hover. */}
            <span
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-ink ${
                i === last ? "" : "hidden group-hover:block"
              }`}
              style={{ bottom: `calc(${(m.points / max) * 100}% + 6px)` }}
            >
              {pts(m.points)}
            </span>
            <span
              className={`w-full max-w-7 rounded-t-[4px] transition-opacity group-hover:opacity-85 ${i === last ? "bg-lime" : "bg-bar"}`}
              style={{ height: `${Math.max(2, (m.points / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 border-t border-white/15 pt-2" aria-hidden>
        {months.map((m, i) => (
          <span key={m.month} className={`flex-1 text-center font-mono text-[10px] ${i === last ? "text-white" : "text-white/45"}`}>
            {monthName(m.month)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Points earned per month</caption>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{monthName(m.month)}</th>
              <td>{pts(m.points)} points</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
