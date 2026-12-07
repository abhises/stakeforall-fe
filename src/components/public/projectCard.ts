import { msg, type T } from "@/i18n/config";
import type { PublicProjectCard } from "@/lib/types";

/** Pastel tiles for the project initials, picked by position so neighbours differ. */
export const TILE_COLORS = ["bg-lime", "bg-[#e6ebfd]", "bg-[#fde5dc]", "bg-[#eceef1]", "bg-lime-soft", "bg-[#fdf0c8]"];

export const STAGE_LABEL: Record<PublicProjectCard["stage"], string> = {
  sprint: msg("In sprint"),
  continuing: msg("Milestone hit"),
  vote: msg("Up for vote"),
  company: msg("Own company"),
  stopped: msg("Stopped"),
};

export const STAGE_BADGE: Record<PublicProjectCard["stage"], string> = {
  sprint: "bg-lime text-ink",
  continuing: "bg-lime-soft text-ink",
  vote: "bg-alert text-alert-ink",
  company: "bg-ink text-white",
  stopped: "bg-paper text-muted",
};

/** The progress line under a project: label and percent (null = no bar). */
export function progressOf(p: PublicProjectCard, t: T): { label: string; pct: number | null } {
  switch (p.stage) {
    case "sprint":
      return { label: t("Sprint {n} · week {week} of {weeks}", { n: p.sprintNumber, week: p.sprintWeek ?? 1, weeks: p.sprintWeeks }), pct: Math.round(((p.sprintWeek ?? 1) / p.sprintWeeks) * 100) };
    case "vote":
      return { label: t("Sprint {n} ended · members vote", { n: p.sprintNumber }), pct: 100 };
    case "continuing":
      return { label: t("Sprint {n} · milestone hit", { n: p.sprintNumber }), pct: 100 };
    case "company":
      return { label: t("Runs as its own company"), pct: null };
    default:
      return { label: t("Stopped"), pct: null };
  }
}
