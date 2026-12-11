import { JoinForm } from "@/components/landing/JoinForm";
import { ProfitCalculator } from "@/components/landing/ProfitCalculator";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { msg } from "@/i18n/config";
import { getT, pageMetadata } from "@/i18n/server";

export async function generateMetadata() {
  return pageMetadata("", "Stakeforall – Profit from every startup you help build", "A startup cooperative. Bring your skills, build startups with a team, and get paid out from every project on the platform.");
}

const STAGES = [
  { n: "01", title: msg("Pitch"), tag: msg("5+ people"), text: msg("Anyone can pitch an idea. Once 5 people with at least 2 different skills say they're in, it becomes a project.") },
  { n: "02", title: msg("Sprint"), tag: msg("6 months"), text: msg("Everyone contributes toward one clear milestone, like the first paying customer or 1,000 signups.") },
  { n: "03", title: msg("Continue or stop"), tag: msg("Vote"), text: msg("Hit the milestone and the startup continues. Miss it and the team votes. Stopping early is a win too.") },
  { n: "04", title: msg("Own company"), tag: msg("Spin-out"), text: msg("Startups that work become their own company. Profit keeps flowing back to the team and every member.") },
];

const SKILLS = [msg("Development"), msg("Marketing"), msg("Sales"), msg("Writing"), msg("Finance"), msg("SEO"), msg("Copywriting"), msg("UX research"), msg("Data & analytics"), msg("Legal"), msg("Product management"), msg("Video & motion"), msg("Customer support")];

const FAQ = [
  {
    q: msg("Do I get paid?"),
    a: msg("No salary or contract upfront. You earn points for every hour you contribute, and those points become a share of the profit from every startup on the platform. Once profits reach a set threshold, you get paid as a contractor. When a startup grows into a fully fledged company, contract discussions will start."),
  },
  {
    q: msg("How much time does it take?"),
    a: msg("It's up to you. There's no minimum and no limit: join as many startups as you like, for as many hours as you like. It's about the hours you put in: 1 hour is 1 point. You join as a member, not an employee: there's no contract and no contractual obligations. You simply choose the startups you want to contribute to."),
  },
  {
    q: msg("What if I leave?"),
    a: msg("Leave a startup, or the cooperative, whenever you like. You keep the points you earned, and the profit share that comes with them."),
  },
  {
    q: msg("How is profit shared?"),
    a: msg("40% goes to the team that built the startup, by points earned on it. 30% goes to all members, by lifetime points. 30% funds growth and new startups."),
  },
];

export default async function Home() {
  const t = await getT();
  return (
    <>
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-10 px-5 pt-10 pb-14 sm:gap-12 sm:px-6 sm:pt-16 sm:pb-20 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("A startup cooperative")}</p>
              <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-5xl lg:text-6xl">
                {t("Profit from every startup you help build.")}
              </h1>
              <p className="mt-6 max-w-lg text-base text-white/70 sm:text-lg">
                {t("Bring your skills for a few hours a week. Build startups with a team. Share the profit from all of them, not just your own.")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#join" className="btn-lime px-5 py-3">{t("Join Stakeforall")}</a>
                <a href="#how" className="btn px-5 py-3 text-white ring-1 ring-white/25 hover:bg-white/10">{t("How it works")}</a>
              </div>
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t sm:mt-12 sm:gap-6 border-white/15 pt-6">
                {[
                  ["1 h", t("is 1 point, no limits")],
                  [t("6 months"), t("to test potential")],
                  ["70%", t("of profit to members")],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="font-mono text-xl font-semibold text-lime sm:text-2xl">{v}</dt>
                    <dd className="mt-1 text-xs text-white/60 sm:text-sm">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Example portfolio */}
            <div className="rounded-2xl bg-ink-2 p-5 ring-1 ring-white/10 sm:p-6">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{t("Example member · your portfolio")}</p>
              <p className="mt-3 font-mono text-4xl font-semibold text-lime sm:text-5xl">1,840</p>
              <p className="text-sm text-white/60">{t("lifetime points")}</p>
              <ul className="mt-6 divide-y divide-white/10">
                {[
                  ["K", "Kettlebase", "+620"],
                  ["N", "Northlane", "+540"],
                  ["P", "Pebblepay", "+410"],
                ].map(([i, name, p]) => (
                  <li key={name} className="flex items-center gap-3 py-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold">{i}</span>
                    <span className="flex-1 font-medium">{name}</span>
                    <span className="font-mono text-sm text-lime">{t("{p} pts", { p })}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/70">
                {t("+ 3 more startups you share in through the member pool")}
              </p>
            </div>
          </div>
        </section>

        {/* Band */}
        <section className="bg-lime">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 sm:px-6 sm:py-10 md:flex-row md:items-center md:justify-between">
            <p className="text-2xl font-bold sm:text-3xl">{t("Try fast. Fail cheap. Grow together.")}</p>
            <p className="max-w-md text-ink/75">
              {t("So we don't bet everything on one startup. We run many experiments and keep the startups that work.")}
            </p>
          </div>
        </section>

        {/* Problem */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <p className="section-label">{t("The problem")}</p>
          <h2 className="mt-4 max-w-2xl text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Talent sits idle. Good ideas die alone.")}</h2>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 md:grid-cols-3">
            {[
              [t("Skills go to waste"), t("Plenty of people have a few hours a week and real skills, but no team to build with.")],
              [t("One bet, all in"), t("Founders put years into a single idea. If it fails, they walk away with nothing.")],
              [t("No team, no launch"), t("Good ideas stall because nobody can cover coding, sales, marketing, support and operations alone.")],
            ].map(([title, d]) => (
              <div key={title} className="rounded-2xl bg-paper p-6">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-2 text-muted">{d}</p>
              </div>
            ))}
          </div>
          <figure className="mt-12 border-l-4 border-lime pl-5 sm:mt-16 sm:pl-6">
            <blockquote className="max-w-3xl text-xl leading-snug font-semibold sm:text-3xl">
              “{t("Even with venture funding, around")} <mark className="bg-lime px-1">{t("75% of startups")}</mark> {t("never return their investors’ money.")}”
            </blockquote>
            <figcaption className="mt-3 font-mono text-xs uppercase tracking-wider text-muted">
              {t("Shikhar Ghosh, Harvard Business School")}
            </figcaption>
          </figure>
        </section>

        {/* Idea */}
        <section className="bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <p className="section-label">{t("The idea")}</p>
            <h2 className="mt-4 max-w-2xl text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Don't bet on one startup. Profit from all of them.")}</h2>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 md:grid-cols-2">
              <div className="card p-6 sm:p-8">
                <p className="eyebrow">{t("Solo founder")}</p>
                <p className="mt-3 font-mono text-4xl font-semibold">{t("1 bet")}</p>
                <p className="mt-3 text-muted">{t("All your time, money and luck rides on a single idea.")}</p>
                <div className="mt-6 flex gap-1.5">
                  <span className="aspect-square max-w-10 flex-1 rounded-lg bg-ink" />
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className="aspect-square max-w-10 flex-1 rounded-lg bg-line" />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-ink p-6 text-white sm:p-8">
                <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{t("Stakeforall member")}</p>
                <p className="mt-3 font-mono text-4xl font-semibold text-lime">{t("Every bet")}</p>
                <p className="mt-3 text-white/70">{t("You contribute to a few startups and share in the profit of every one on the platform.")}</p>
                <div className="mt-6 flex gap-1.5">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={`aspect-square max-w-10 flex-1 rounded-lg ${i < 3 ? "bg-lime" : "bg-lime/35"}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-6 sm:py-24">
          <p className="section-label">{t("How it works")}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("From pitch to company in four stages")}</h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 md:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((s, i) => (
              <li key={s.n} className={`rounded-2xl p-6 ${i === 3 ? "bg-lime" : "bg-paper"}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-muted">{s.n}</span>
                  <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">{t(s.tag)}</span>
                </div>
                <h3 className="mt-6 text-2xl font-bold sm:mt-8">{t(s.title)}</h3>
                <p className="mt-2 text-sm text-ink/70">{t(s.text)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Who joins */}
        <section className="bg-paper">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="section-label">{t("Who joins")}</p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Everyone has a skill.")}</h2>
              <p className="mt-4 max-w-lg text-muted">
                {t("Skills matter, but drive matters as well. We're looking for people who get things done and want to grow.")}
              </p>
              <ul className="mt-8 flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <li key={s} className="rounded-full bg-white px-3 py-1.5 text-sm sm:px-4 sm:py-2 font-medium ring-1 ring-line">{t(s)}</li>
                ))}
              </ul>
            </div>
            <dl className="card divide-y divide-line self-start">
              {[
                ["1 h", t("is 1 point. Every hour counts the same.")],
                ["∞", t("No limits. Join as many startups as you like, for as many hours as you like.")],
                ["€0", t("salary at the start. You earn points instead.")],
              ].map(([v, l]) => (
                <div key={l} className="flex items-baseline gap-4 p-5 sm:gap-5 sm:p-6">
                  <dt className="w-16 shrink-0 font-mono text-2xl font-semibold sm:w-20 sm:text-3xl">{v}</dt>
                  <dd className="text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Points */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <div className="grid grid-cols-1 gap-10 rounded-3xl bg-ink p-6 text-white sm:p-12 lg:grid-cols-2 lg:gap-0">
            <div className="lg:pr-12">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{t("Point system")}</p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{t("Every hour counts. Fairly.")}</h2>
              <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center sm:mt-10 sm:gap-3">
                <Term title={t("Points")} sub={t("what you earn")} lime />
                <Op>=</Op>
                <Term title={t("Hours")} sub={t("logged and approved")} />
              </div>
              <p className="mt-8 max-w-md text-white/60">
                {t("Leave anytime and keep your points. They keep earning you a share of profit from every startup on the platform.")}
              </p>
            </div>
            <figure className="flex flex-col justify-center border-t border-white/10 pt-10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
              <span className="font-serif text-7xl leading-none text-lime" aria-hidden>&ldquo;</span>
              <blockquote className="mt-2 text-3xl leading-tight font-semibold sm:text-4xl">
                {t("Every hour of every human being is")} <span className="text-lime">{t("the same.")}</span>
              </blockquote>
            </figure>
          </div>
        </section>

        {/* Profit */}
        <section id="profit" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-16 sm:px-6 sm:pb-24">
          <p className="section-label">{t("How profit is shared")}</p>
          <h2 className="mt-4 mb-8 max-w-3xl sm:mb-12 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("40% to the team. 30% to everyone. 30% to growth.")}</h2>
          <ProfitCalculator />
        </section>

        {/* Bring a startup */}
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 sm:pb-24">
          <div className="flex flex-col gap-6 rounded-3xl bg-lime p-6 sm:p-12 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest">{t("Already have a startup?")}</p>
              <p className="mt-3 max-w-xl text-2xl font-bold sm:text-3xl">{t("Short on time or people? Hand it over and still profit from it.")}</p>
            </div>
            <a href="#join" className="btn-dark shrink-0 self-start px-5 py-3 md:self-auto">{t("Bring your startup")}</a>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-paper">
          <div className="mx-auto grid grid-cols-1 max-w-6xl scroll-mt-20 gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <p className="section-label">{t("FAQ")}</p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Straight answers.")}</h2>
            </div>
            <div className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {FAQ.map((f) => (
                <details key={f.q} className="group p-5 sm:p-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold sm:text-lg">
                    {t(f.q)}
                    <span className="font-mono text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-muted">{t(f.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Join */}
        <section id="join" className="scroll-mt-24 md:scroll-mt-16 bg-ink text-white">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("Join")}</p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Skills in. Profit out.")}</h2>
              <p className="mt-5 max-w-sm text-white/65">
                {t("Tell us what you're good at. An admin reviews every application and sends you a login.")}
              </p>
            </div>
            <JoinForm />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function Term({ title, sub, lime }: { title: string; sub: string; lime?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 sm:p-5 ${lime ? "bg-lime text-ink" : "bg-white/5 ring-1 ring-white/10"}`}>
      <p className="text-2xl font-bold">{title}</p>
      <p className={`mt-1 text-xs ${lime ? "text-ink/70" : "text-white/55"}`}>{sub}</p>
    </div>
  );
}

function Op({ children }: { children: string }) {
  return <span className="font-mono text-2xl leading-none text-white/40 sm:text-3xl">{children}</span>;
}
