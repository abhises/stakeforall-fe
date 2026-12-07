import type { SkillLevel, Stage } from "./types";

export const SKILL_LEVELS: Record<SkillLevel, { label: string; multiplier: number }> = {
  starter: { label: "Starter", multiplier: 1.0 },
  skilled: { label: "Skilled", multiplier: 1.0 },
  senior: { label: "Senior", multiplier: 1.0 },
  expert: { label: "Expert", multiplier: 1.0 },
};

/** Same split as the API's rules (stakeforall-be/src/config/rules.ts). */
export const SPLIT = { team: 0.4, allMembers: 0.3, growth: 0.3 };

/** The skills offered on the join form and in pitches (mirrors the API's list). */
export const ALL_SKILLS = [
  "Development", "Frontend development", "Backend development", "Mobile development", "DevOps & cloud",
  "QA & testing", "AI & machine learning", "Data engineering", "Data & analytics",
  "UX research", "Brand & identity", "Video & motion", "Photography", "Marketing", "Performance marketing",
  "SEO", "Social media", "Email marketing", "Community building", "Sales", "Business development",
  "Customer support", "Writing", "Copywriting", "Content creation", "Translation & localization", "Finance",
  "Accounting", "Fundraising", "Legal", "Product management", "Project management", "Operations", "HR & recruiting",
];
export const MAIN_SKILLS = ["Development", "Marketing", "Sales", "Writing", "Finance"];

export const STAGES: Record<Stage, { label: string; tone: string; dot: string }> = {
  sprint: { label: "Sprint", tone: "bg-lime-soft text-ink", dot: "bg-lime-deep" },
  vote: { label: "Vote open", tone: "bg-alert text-alert-ink", dot: "bg-alert-ink" },
  continuing: { label: "Continuing", tone: "bg-paper text-ink", dot: "bg-lime-deep" },
  company: { label: "Company", tone: "bg-ink text-white", dot: "bg-ink" },
  stopped: { label: "Stopped", tone: "bg-paper text-muted", dot: "bg-muted" },
};

export const MILESTONE_TYPES = [
  { value: "signups", label: "Signups" },
  { value: "first_paying_customer", label: "First paying customer" },
  { value: "working_prototype", label: "Working prototype" },
];

export const num = (n: number, digits = 0) =>
  n.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const pts = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 1 });
export const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;
export const eur = (n: number) =>
  n.toLocaleString("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export const mult = (n: number) => `×${n.toFixed(Number.isInteger(n * 10) ? 1 : 2)}`;
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }).toUpperCase();
export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const monthName = (yyyyMm: string) =>
  new Date(`${yyyyMm}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
export const today = () => new Date().toISOString().slice(0, 10);

/** "Today", "Yesterday", "3 days ago", "2 weeks ago", "1 month ago". */
export function ago(iso: string, now: number) {
  const days = Math.floor((now - new Date(iso).getTime()) / 864e5);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`;
  return `${Math.floor(days / 30)} month${days < 60 ? "" : "s"} ago`;
}
/** "Mon 7 Dec" */
export const dayDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
/** ISO week number (1–53) of a date, e.g. 50 for 7 Dec 2026. */
export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
/** 00:00 UTC on this week's Monday, as an ISO string. */
export function weekStartIso(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString();
}
/** Hours with up to two decimals: 1.5, 0.25, 1,711 */
export const hrs = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
