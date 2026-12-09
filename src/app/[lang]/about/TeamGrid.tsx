"use client";

import Link from "next/link";
import { avatarSrc } from "@/components/ui";
import { useT } from "@/i18n/client";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";

/** Soft backgrounds for people without a picture, so the grid doesn't look empty. */
const TONES = ["bg-lime", "bg-[#dfe4fb]", "bg-[#fbe3dc]", "bg-[#e7f3cf]", "bg-[#fdf1c7]", "bg-line"];
const TAG_TONES = ["bg-lime", "bg-lime-soft", "bg-[#e6e9fb]", "bg-[#fbe5de]", "bg-[#fdf1c7]"];

export function TeamGrid() {
  const t = useT();
  const { data: team, error } = useResource(api.publicTeam);
  const count = team?.length ?? 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">{t("The team")}{team ? ` · ${count === 1 ? t("1 member") : t("{n} members", { n: count })}` : ""}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("The people behind the startups.")}</h2>
        </div>
        <p className="max-w-xs text-muted">{t("Official titles are boring, so everyone picked their own.")}</p>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
        {team?.map((m, i) => {
          const src = avatarSrc(m.avatarUrl);
          return (
            <li key={m.id} className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-line">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- member pictures come from our API
                <img src={src} alt="" className="size-24 rounded-full object-cover" />
              ) : (
                <span className={`flex size-24 items-center justify-center rounded-full text-2xl font-bold ${TONES[i % TONES.length]}`}>{m.initials}</span>
              )}
              {m.funTitle && (
                <span className={`mt-4 self-start rounded-md px-2 py-0.5 font-mono text-[11px] ${TAG_TONES[i % TAG_TONES.length]}`}>{m.funTitle}</span>
              )}
              <p className="mt-3 text-lg font-bold">{m.name}</p>
              {m.linkedinUrl && (
                <div className="mt-auto pt-4">
                  <a
                    href={m.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ring-1 ring-line hover:bg-paper"
                  >
                    <span className="flex size-5 items-center justify-center rounded bg-[#0a66c2] text-[10px] font-bold text-white" aria-hidden>in</span>
                    LinkedIn
                  </a>
                </div>
              )}
            </li>
          );
        })}
        <li className="flex flex-col rounded-2xl bg-ink p-6 text-white">
          <span className="flex size-24 items-center justify-center rounded-full border-2 border-dashed border-white/30 text-3xl text-lime">?</span>
          <span className="mt-4 self-start rounded-md bg-lime px-2 py-0.5 font-mono text-[11px] text-ink">{t("Future legend")}</span>
          <p className="mt-3 text-lg font-bold">{t("You?")}</p>
          <p className="mt-1 text-sm text-white/70">{t("Bring a skill and a few hours a week. Pick your own title.")}</p>
          <Link href="/#join" className="btn-lime mt-4 self-start">{t("Join us")}</Link>
        </li>
      </ul>
      {error && <p className="mt-4 text-sm text-muted">{t("Couldn't load the team right now.")}</p>}
    </>
  );
}
