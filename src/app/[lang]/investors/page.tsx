import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { msg } from "@/i18n/config";
import { getT, pageMetadata } from "@/i18n/server";
import { Calculator } from "./Calculator";
import { ConceptsToBack, InterestForm, TeamsToBack } from "./Rounds";

export async function generateMetadata() {
  return pageMetadata("/investors", "Investors", "Back the teams, share the profit. Every euro you invest earns one point, just like an hour contributed.");
}

const STEPS = [
  [msg("Pick a startup"), msg("Browse the teams. Each one shows what it's building, its milestone and how far the sprint is.")],
  [msg("Invest"), msg("Tell us which team and how much you have in mind. Nothing is binding until you sign the investor agreement.")],
  [msg("Earn points"), msg("€1 = 1 point in that startup. You can follow the team's progress in your investor account.")],
  [msg("Get paid out"), msg("When the startup makes a profit, it is paid out by points. Your share grows with your input.")],
];

const FAQ = [
  {
    q: msg("What do I get for my money?"),
    a: msg("Points: one point for every euro. Just like hours, they count in the startup you back (its 40% project share) and in every other startup on the platform (the 30% shared by all)."),
  },
  {
    q: msg("When do I get paid?"),
    a: msg("Only when the startup makes a profit. Profit is revenue minus costs, and it is shared 40% to the project team and its investors, 30% to all members and 30% to growth."),
  },
  {
    q: msg("Can I lose my money?"),
    a: msg("Yes. Most startups fail, and if a project stops, there may be nothing to pay out. Only invest money you can afford to lose. However, just like hours, your investment goes into all projects: your points also count in the 30% of profit shared across every startup on the platform, so one failed project does not mean you get nothing."),
  },
  { q: msg("Who can invest?"), a: msg("Anyone over 18 who signs the investor agreement. Members can invest too, on top of the points they earn with hours.") },
  { q: msg("Is this final?"), a: msg("No. The investor terms are still being worked out with legal advisers. Pledges are not binding until you sign the agreement.") },
];

export default async function InvestorsPage() {
  const t = await getT();
  return (
    <>
      <SiteHeader active="investors" />
      <main>
        <section className="bg-ink text-white">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("Investors")}</p>
              <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">{t("Back the teams. Share the profit.")}</h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/70">
                {t("Members put in hours. Investors put in money. Both earn points the same way, and points decide how profit is paid out.")}
              </p>
              <a href="#rounds" className="btn-lime mt-8 px-5 py-3">{t("See the teams")}</a>
            </div>
            <div className="rounded-3xl bg-ink-2 p-8 text-center ring-1 ring-white/10 sm:p-12">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{t("The rate")}</p>
              <p className="mt-4 text-6xl font-bold sm:text-7xl">
                €1 <span className="text-white/40">=</span> <span className="text-lime">{t("1 pt")}</span>
              </p>
              <p className="mx-auto mt-5 max-w-xs text-sm text-white/65">
                {t("Every euro you invest earns one point in that startup, just like every hour a member contributes earns a point.")}
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <p className="section-label">{t("How it works")}</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Four steps from euro to payout.")}</h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className={`rounded-2xl p-6 ring-1 ${i === STEPS.length - 1 ? "bg-lime-soft/60 ring-lime-soft" : "bg-white ring-line"}`}>
                <p className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-xl font-bold">{t(title)}</h3>
                <p className="mt-2 text-[15px] text-ink/75">{t(text)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <Calculator />
          </div>
        </section>

        <section id="rounds" className="scroll-mt-24 bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <TeamsToBack />
            <ConceptsToBack />
            <div id="interest" className="mt-14 scroll-mt-24">
              <InterestForm />
            </div>
          </div>
        </section>

        <section className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="section-label">{t("Investor FAQ")}</p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl lg:text-5xl">{t("Good to know before you invest.")}</h2>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f, i) => (
              <details key={f.q} className="group py-5" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold sm:text-lg">
                  {t(f.q)}
                  <span className="font-mono text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 text-muted">{t(f.a)}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
