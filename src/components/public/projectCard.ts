import type { PublicProjectCard } from "@/lib/types";

/** Pastel tiles for the project initials, picked by position so neighbours differ. */
export const TILE_COLORS = ["bg-lime", "bg-[#e6ebfd]", "bg-[#fde5dc]", "bg-[#eceef1]", "bg-lime-soft", "bg-[#fdf0c8]"];

export const STAGE_LABEL: Record<PublicProjectCard["stage"], string> = {
  sprint: "In sprint",
  continuing: "Milestone hit",
  vote: "Up for vote",
  company: "Own company",
  stopped: "Stopped",
};

export const STAGE_BADGE: Record<PublicProjectCard["stage"], string> = {
  sprint: "bg-lime text-ink",
  continuing: "bg-lime-soft text-ink",
  vote: "bg-alert text-alert-ink",
  company: "bg-ink text-white",
  stopped: "bg-paper text-muted",
};

/** The progress line under a project: label and percent (null = no bar). */
export function progressOf(p: PublicProjectCard): { label: string; pct: number | null } {
  switch (p.stage) {
    case "sprint":
      return { label: `Sprint ${p.sprintNumber} · week ${p.sprintWeek ?? 1} of ${p.sprintWeeks}`, pct: Math.round(((p.sprintWeek ?? 1) / p.sprintWeeks) * 100) };
    case "vote":
      return { label: `Sprint ${p.sprintNumber} ended · members vote`, pct: 100 };
    case "continuing":
      return { label: `Sprint ${p.sprintNumber} · milestone hit`, pct: 100 };
    case "company":
      return { label: "Runs as its own company", pct: null };
    default:
      return { label: "Stopped", pct: null };
  }
}
