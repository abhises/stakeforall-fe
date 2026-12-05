"use client";

import { useState } from "react";
import { eur, SPLIT } from "@/lib/format";

const parts = [
  { key: "team", label: "To the team", note: "by points earned on that startup", tone: "bg-ink", share: SPLIT.team },
  { key: "allMembers", label: "To all members", note: "by lifetime points on the platform", tone: "bg-lime", share: SPLIT.allMembers },
  { key: "growth", label: "To growth", note: "budgets for new startups", tone: "bg-bar", share: SPLIT.growth },
] as const;

export function ProfitCalculator() {
  const [revenue, setRevenue] = useState(15000);
  const [costs, setCosts] = useState(5000);
  const profit = Math.max(0, revenue - costs);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        {/* The split itself, as one bar with 2px gaps between parts. */}
        <div className="flex h-12 gap-0.5 overflow-hidden rounded-xl sm:h-14" role="img" aria-label="40% team, 30% all members, 30% growth">
          {parts.map((p) => (
            <div
              key={p.key}
              style={{ width: `${p.share * 100}%` }}
              className={`flex items-center px-3 font-mono text-sm font-semibold ${p.tone} ${p.key === "team" ? "text-white" : "text-ink"}`}
            >
              {p.share * 100}%
            </div>
          ))}
        </div>
        <ul className="mt-6 space-y-4">
          {parts.map((p) => (
            <li key={p.key} className="flex gap-3">
              <span className={`mt-1.5 size-3 shrink-0 rounded-sm ${p.tone}`} aria-hidden />
              <div>
                <p className="font-semibold">
                  {p.share * 100}% {p.label.toLowerCase()}
                </p>
                <p className="text-sm text-muted">{p.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-5 sm:p-6">
        <p className="eyebrow">Profit calculator</p>
        <div className="mt-5 space-y-5">
          <Slider label="Monthly revenue" value={revenue} max={50000} onChange={setRevenue} />
          <Slider label="Monthly costs" value={costs} max={30000} onChange={setCosts} />
        </div>
        <div className="mt-6 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm text-muted">Profit</span>
          <span className="font-mono text-2xl font-semibold">{eur(profit)}</span>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
          {parts.map((p) => (
            <div key={p.key} className="min-w-0 rounded-xl bg-paper p-2.5 sm:p-3">
              <dt className="flex items-center gap-1.5 text-[11px] text-muted sm:text-xs">
                <span className={`size-2 rounded-sm ${p.tone}`} aria-hidden />
                {p.label.replace("To ", "")}
              </dt>
              <dd className="mt-1 truncate font-mono text-sm font-semibold sm:text-lg">{eur(profit * p.share)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-mono font-semibold">{eur(value)}</span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={500}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-ink"
      />
    </label>
  );
}
