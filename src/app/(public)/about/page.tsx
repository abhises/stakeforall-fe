import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/public/SiteHeader";
import { Logo } from "@/components/ui";
import { TeamGrid } from "./TeamGrid";

export const metadata: Metadata = {
  title: "About us",
  description: "Nobody should build a startup alone. Meet the people behind Stakeforall.",
};

const PROBLEMS = [
  ["Learning never stops", "New tools come out every month. Courses teach you the theory, but you only really learn by building something real with other people."],
  ["Job searching is hard", "Applying for jobs can take months. Meanwhile your skills get rusty and there is a gap on your CV. Here you keep working on real products and have something to show."],
  ["Building alone is lonely", "Most founders start alone and do everything themselves. Without a team you lose speed, motivation and the people who tell you the truth."],
  ["Most startups fail", "Even with venture funding, around 75% of startups never return their investors’ money. Betting everything on one idea is a big risk."],
  ["Side projects die quietly", "Without deadlines or teammates, side projects get pushed to “next weekend” until they’re forgotten. A team keeps the work moving."],
  ["Experience is locked behind experience", "Juniors need experience to get hired, and they need to be hired to get experience. Real startup work breaks that loop."],
  ["Your network is too small", "Most people only know people in their own field. A developer rarely meets a growth marketer, and a marketer rarely meets a salesperson. Startups need all of them."],
  ["Freelancing doesn’t build anything lasting", "You get paid per project, and then the project ends. You never share in the value you helped create."],
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader active="about" />
      <main>
        {/* Hero */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">About us</p>
              <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">Nobody should build a startup alone.</h1>
            </div>
            <p className="text-lg leading-relaxed text-white/70">
              We&apos;re people who like to learn, build and try things. Some of us are between jobs, some work full time, some just want to keep
              their skills sharp. Together we test many startup ideas, so no one has to bet everything on one.
            </p>
          </div>
        </section>

        {/* Why we started */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <p className="section-label">Why we started</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">Problems we all know too well.</h2>
          <ol className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map(([title, text], i) => (
              <li key={title} className="rounded-2xl p-6 ring-1 ring-line">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 grid gap-4 sm:mt-20 md:grid-cols-2">
            <div className="rounded-3xl bg-ink p-8 text-white sm:p-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-lime">What changed</p>
              <h3 className="mt-4 text-3xl font-bold sm:text-4xl">AI made small teams fast.</h3>
              <p className="mt-4 text-white/70">
                A prototype that took months now takes days. A landing page takes an afternoon. With AI, a small team can test an idea in weeks,
                and every member learns the tools that employers ask for today.
              </p>
            </div>
            <div className="rounded-3xl bg-lime p-8 sm:p-10">
              <p className="font-mono text-[11px] uppercase tracking-widest">Our fallback</p>
              <h3 className="mt-4 text-3xl font-bold sm:text-4xl">When a startup fails, you don&apos;t start from zero.</h3>
              <p className="mt-4 text-ink/80">
                Most startups fail. That&apos;s normal. Here, a stopped project still leaves you with new skills, real work for your portfolio, a
                team that knows you, and your points. You keep profiting from the startups that do work, and you can join a new project any time.
              </p>
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <TeamGrid />
          </div>
        </section>

        {/* CTA */}
        <section className="bg-ink text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-16 sm:px-6 sm:py-20 md:flex-row md:items-center md:justify-between">
            <p className="text-4xl font-bold sm:text-5xl">
              Try fast. Fail cheap. <span className="text-lime">Grow together.</span>
            </p>
            <Link href="/#join" className="btn-lime shrink-0 self-start px-5 py-3 md:self-auto">Join Stakeforall</Link>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-8 text-sm sm:px-6">
          <Logo dark />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>stakeforall.com · Helsinki region · Europe</span>
            <Link href="/" className="underline underline-offset-4 hover:text-white">Home</Link>
            <Link href="/login" className="underline underline-offset-4 hover:text-white">Member login</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
