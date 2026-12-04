import { monthName, num } from "@/lib/format";

/**
 * One series of monthly values on a light card: ink bars, 4px rounded tops on the baseline,
 * the latest value labelled, the rest on hover. A hidden table carries the numbers for screen readers.
 */
export function MonthlyBars({ title, unit, data }: { title: string; unit: string; data: { month: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const last = data.length - 1;
  return (
    <figure>
      <div className="flex h-40 items-end gap-2" aria-hidden>
        {data.map((d, i) => (
          <div key={d.month} className="group relative flex h-full flex-1 items-end justify-center">
            <span
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-white ${
                i === last ? "" : "hidden group-hover:block"
              }`}
              style={{ bottom: `calc(${(d.value / max) * 100}% + 6px)` }}
            >
              {num(d.value)} {unit}
            </span>
            <span className="w-full max-w-8 rounded-t-[4px] bg-ink transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 border-t border-line pt-2" aria-hidden>
        {data.map((d) => (
          <span key={d.month} className="flex-1 text-center font-mono text-[10px] text-muted">{monthName(d.month)}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}><th scope="row">{monthName(d.month)}</th><td>{num(d.value)} {unit}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
