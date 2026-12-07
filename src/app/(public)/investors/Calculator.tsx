"use client";

import { useId, useState } from "react";

const eur = (n: number) => `€${Math.round(n).toLocaleString("en-GB")}`;
const pts = (n: number) => `${Math.round(n).toLocaleString("en-GB")} pts`;

/** Example only: your euros as points against the team's hour points, on the 40% project pool. */
export function Calculator() {
  const [invest, setInvest] = useState(5_000);
  const [teamPoints, setTeamPoints] = useState(12_000);
  const [profit, setProfit] = useState(60_000);
  const share = invest / (invest + teamPoints || 1);
  const pool = profit * 0.4;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-3xl bg-paper p-6 sm:p-8">
        <p className="eyebrow">Example calculator</p>
        <h3 className="mt-3 text-3xl font-bold sm:text-4xl">What could your points be worth?</h3>
        <div className="mt-8 space-y-7">
          <Slider label="You invest" value={invest} onChange={setInvest} min={100} max={50_000} step={100} format={eur} />
          <Slider label="Team's points from hours" value={teamPoints} onChange={setTeamPoints} min={1_000} max={50_000} step={500} format={pts} />
          <Slider label="Yearly profit of the startup" value={profit} onChange={setProfit} min={0} max={200_000} step={5_000} format={eur} />
        </div>
      </div>
      <div className="flex flex-col rounded-3xl bg-ink p-6 text-white sm:p-8" aria-live="polite">
        <dl className="divide-y divide-white/10">
          {[
            ["Your points", pts(invest)],
            ["Your share of the team pool", `${(share * 100).toFixed(1)}%`],
            ["Team pool (40% of profit)", eur(pool)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-white/70">{k}</dt>
              <dd className="font-mono">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-white/60">Your estimated yearly payout</p>
        <p className="mt-1 text-5xl font-bold text-lime sm:text-6xl">{eur(share * pool)}</p>
        <p className="mt-6 text-sm leading-relaxed text-white/55">
          An example, not a promise. This shows the 40% project pool only. Like hours, your points also count in the 30% shared across all
          startups. Most startups make no profit, and you can lose what you invest.
        </p>
      </div>
    </div>
  );
}

function Slider(props: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (n: number) => string }) {
  const id = useId();
  const pct = ((props.value - props.min) / (props.max - props.min)) * 100;
  return (
    <div>
      <div className="flex justify-between gap-4">
        <label htmlFor={id} className="font-medium">{props.label}</label>
        <span className="font-mono">{props.format(props.value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full accent-lime"
        style={{ background: `linear-gradient(to right, var(--color-lime) ${pct}%, var(--color-ink-3) ${pct}%)` }}
      />
    </div>
  );
}
