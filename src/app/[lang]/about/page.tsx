import Link from "next/link";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { msg } from "@/i18n/config";
import { getT, pageMetadata } from "@/i18n/server";
// import { TeamGrid } from "./TeamGrid";

export async function generateMetadata() {
  return pageMetadata("/about", "About us", "Nobody should build a startup alone. Meet the people behind Stakeforall.");
}

const PROBLEMS = [
  [msg("Learning never stops"), msg("New tools come out every month. Courses teach you the theory, but you only really learn by building something real with other people.")],
  [msg("Job searching is hard"), msg("Applying for jobs can take months. Meanwhile your skills get rusty and there is a gap on your CV. Here you keep contributing to real products and have something to show.")],
  [msg("Building alone is lonely"), msg("Most founders start alone and do everything themselves. Without a team you lose speed, motivation and the people who tell you the truth.")],
  [msg("Most startups fail"), msg("Even with venture funding, around 75% of startups never return their investors’ money. Betting everything on one idea is a big risk.")],
  [msg("Side projects die quietly"), msg("Without deadlines or teammates, side projects get pushed to “next weekend” until they’re forgotten. A team keeps the project moving.")],
  [msg("Experience is locked behind experience"), msg("Juniors need experience to get hired, and they need to be hired to get experience. Contributing to a real startup breaks that loop.")],
  [msg("Your network is too small"), msg("Most people only know people in their own field. A developer rarely meets a growth marketer, and a marketer rarely meets a salesperson. Startups need all of them.")],
  [msg("Freelancing doesn’t build anything lasting"), msg("You get paid per project, and then the project ends. You never share in the value you helped create.")],
];

export default async function AboutPage() {
  const t = await getT();
  return (
    <>
      <SiteHeader active="about" />
      <main>
        {/* Hero */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-8 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("About us")}</p>
              <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">{t("Nobody should build a startup alone.")}</h1>
            </div>
            <p className="text-lg leading-relaxed text-white/70">
              {t("We're people who like to learn, build and try things. Some of us are between jobs, some work full time, some just want to keep their skills sharp. Together we test many startup ideas, so no one has to bet everything on one.")}
            </p>
          </div>
        </section>

        {/* Why we started */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <p className="section-label">{t("Why we started")}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Problems we all know too well.")}</h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map(([title, text], i) => (
              <li key={title} className="rounded-2xl p-6 ring-1 ring-line">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-bold">{t(title)}</h3>
                <p className="mt-2 text-sm text-muted">{t(text)}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 grid grid-cols-1 gap-4 sm:mt-20 md:grid-cols-2">
            <div className="rounded-3xl bg-ink p-8 text-white sm:p-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-lime">{t("What changed")}</p>
              <h3 className="mt-4 text-3xl font-bold sm:text-4xl">{t("AI made small teams fast.")}</h3>
              <p className="mt-4 text-white/70">
                {t("A prototype that took months now takes days. A landing page takes an afternoon. With AI, a small team can test an idea in weeks, and every member learns the tools that employers ask for today.")}
              </p>
            </div>
            <div className="rounded-3xl bg-lime p-8 sm:p-10">
              <p className="font-mono text-[11px] uppercase tracking-widest">{t("Our fallback")}</p>
              <h3 className="mt-4 text-3xl font-bold sm:text-4xl">{t("When a startup fails, you don't start from zero.")}</h3>
              <p className="mt-4 text-ink/80">
                {t("Most startups fail. That's normal. Here, a stopped project still leaves you with new skills, real contributions for your portfolio, a team that knows you, and your points. You keep profiting from the startups that do work, and you can join a new project any time.")}
              </p>
            </div>
          </div>
        </section>

        {/* Team — hidden for now. Uncomment (and the TeamGrid import) to bring it back.
        <section className="bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <TeamGrid />
          </div>
        </section>
        */}

        {/* CTA */}
        <section className="bg-ink text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-16 sm:px-6 sm:py-20 md:flex-row md:items-center md:justify-between">
            <p className="text-4xl font-bold sm:text-5xl">
              {t("Try fast. Fail cheap.")} <span className="text-lime">{t("Grow together.")}</span>
            </p>
            <Link href="/#join" className="btn-lime shrink-0 self-start px-5 py-3 md:self-auto">{t("Join Stakeforall")}</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
