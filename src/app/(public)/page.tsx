import Link from "next/link";
import { JoinForm } from "@/components/landing/JoinForm";
import { ProfitCalculator } from "@/components/landing/ProfitCalculator";
import { Logo } from "@/components/ui";

const STAGES = [
  { n: "01", title: "Pitch", tag: "5–8 people", text: "Anyone pitches an idea. Once 5 people with at least 2 different skills say they're in, it becomes a startup." },
  { n: "02", title: "Sprint", tag: "8 weeks", text: "The team works toward one clear milestone, like the first paying customer or 1,000 signups." },
  { n: "03", title: "Continue or stop", tag: "Vote", text: "Hit the milestone and the startup continues. Miss it and the team votes. Stopping early is a win too." },
  { n: "04", title: "Own company", tag: "Spin-out", text: "Startups that work become their own company. Profit keeps flowing back to the team and every member." },
];

const SKILLS = ["Development", "Design", "Marketing", "Sales", "Writing", "Finance", "SEO", "Copywriting", "UX research", "Data & analytics", "Legal", "Product management", "Video & motion", "Customer support"];

const FAQ = [
  {
    q: "Do I get paid?",
    a: "Not a salary. You earn points for every hour you put in, and points become a share of profit from every startup on the platform. You invoice payouts through your own company.",
  },
  {
    q: "How much time does it take?",
    a: "At least 5 hours a week per startup, on up to 4 startups at a time. Most members keep a day job.",
  },
  {
    q: "What if I leave?",
    a: "Leave a startup, or the cooperative, whenever you like. You keep the points you earned, and the profit share that comes with them.",
  },
  {
    q: "How is profit shared?",
    a: "40% goes to the team that built the startup, by points earned on it. 30% goes to all members, by lifetime points. 30% funds growth and new startups.",
  },
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <Logo dark />
          <div className="hidden items-center gap-7 text-sm text-white/70 md:flex">
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#profit" className="hover:text-white">Profit</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn rounded-lg px-3 py-1.5 text-white ring-1 ring-white/30 hover:bg-white/10">
              Member login
            </Link>
            <a href="#join" className="btn-lime rounded-lg px-3 py-1.5">Join</a>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-16 pb-20 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">A startup cooperative</p>
              <h1 className="mt-5 text-5xl leading-[1.02] font-bold sm:text-6xl">
                Profit from every startup you help build.
              </h1>
              <p className="mt-6 max-w-lg text-lg text-white/70">
                Bring your skills for a few hours a week. Build startups with a team. Share the profit from all of them, not just your own.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#join" className="btn-lime px-5 py-3">Join Stakeforall</a>
                <a href="#how" className="btn px-5 py-3 text-white ring-1 ring-white/25 hover:bg-white/10">How it works</a>
              </div>
              <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-white/15 pt-6">
                {[
                  ["5 h", "a week per startup"],
                  ["8 weeks", "per sprint"],
                  ["70%", "of profit to members"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="font-mono text-2xl font-semibold text-lime">{v}</dt>
                    <dd className="mt-1 text-sm text-white/60">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Example portfolio */}
            <div className="rounded-2xl bg-ink-2 p-6 ring-1 ring-white/10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Example member · your portfolio</p>
              <p className="mt-3 font-mono text-5xl font-semibold text-lime">1,840</p>
              <p className="text-sm text-white/60">lifetime points</p>
              <ul className="mt-6 divide-y divide-white/10">
                {[
                  ["K", "Kettlebase", "+620"],
                  ["N", "Northlane", "+540"],
                  ["P", "Pebblepay", "+410"],
                ].map(([i, name, p]) => (
                  <li key={name} className="flex items-center gap-3 py-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold">{i}</span>
                    <span className="flex-1 font-medium">{name}</span>
                    <span className="font-mono text-sm text-lime">{p} pts</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/70">
                + 3 more startups you share in through the member pool
              </p>
            </div>
          </div>
        </section>

        {/* Band */}
        <section className="bg-lime">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 md:flex-row md:items-center md:justify-between">
            <p className="text-3xl font-bold">Try fast. Fail cheap. Grow together.</p>
            <p className="max-w-md text-ink/75">
              So we don&apos;t bet everything on one startup. We run many small, cheap experiments and keep the ones that work.
            </p>
          </div>
        </section>

        {/* Problem */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <p className="section-label">The problem</p>
          <h2 className="mt-4 max-w-2xl text-4xl font-bold sm:text-5xl">Talent sits idle. Good ideas die alone.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              ["Skills go to waste", "Plenty of people have a few hours a week and real skills, but no team to build with."],
              ["One bet, all in", "Founders put years into a single idea. If it fails, they walk away with nothing."],
              ["No team, no launch", "Good ideas stall because nobody can cover design, code, sales and marketing alone."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-paper p-6">
                <h3 className="text-lg font-bold">{t}</h3>
                <p className="mt-2 text-muted">{d}</p>
              </div>
            ))}
          </div>
          <figure className="mt-16 border-l-4 border-lime pl-6">
            <blockquote className="max-w-3xl text-2xl leading-snug font-semibold sm:text-3xl">
              “Even with venture funding, around <mark className="bg-lime px-1">75% of startups</mark> never return their investors’ money.”
            </blockquote>
            <figcaption className="mt-3 font-mono text-xs uppercase tracking-wider text-muted">
              Shikhar Ghosh, Harvard Business School
            </figcaption>
          </figure>
        </section>

        {/* Idea */}
        <section className="bg-paper">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <p className="section-label">The idea</p>
            <h2 className="mt-4 max-w-2xl text-4xl font-bold sm:text-5xl">Don&apos;t bet on one startup. Profit from all of them.</h2>
            <div className="mt-12 grid gap-4 md:grid-cols-2">
              <div className="card p-8">
                <p className="eyebrow">Solo founder</p>
                <p className="mt-3 font-mono text-4xl font-semibold">1 bet</p>
                <p className="mt-3 text-muted">All your time, money and luck rides on a single idea.</p>
                <div className="mt-6 flex gap-1.5">
                  <span className="h-10 w-10 rounded-lg bg-ink" />
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className="h-10 w-10 rounded-lg bg-line" />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-ink p-8 text-white">
                <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Stakeforall member</p>
                <p className="mt-3 font-mono text-4xl font-semibold text-lime">Every bet</p>
                <p className="mt-3 text-white/70">You work on a few startups and share in the profit of every one on the platform.</p>
                <div className="mt-6 flex gap-1.5">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={`h-10 w-10 rounded-lg ${i < 3 ? "bg-lime" : "bg-lime/35"}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
          <p className="section-label">How it works</p>
          <h2 className="mt-4 text-4xl font-bold sm:text-5xl">From pitch to company in four stages</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((s, i) => (
              <li key={s.n} className={`rounded-2xl p-6 ${i === 3 ? "bg-lime" : "bg-paper"}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-muted">{s.n}</span>
                  <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">{s.tag}</span>
                </div>
                <h3 className="mt-8 text-2xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-ink/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Who joins */}
        <section className="bg-paper">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="section-label">Who joins</p>
              <h2 className="mt-4 text-4xl font-bold sm:text-5xl">Everyone has a skill.</h2>
              <p className="mt-4 max-w-lg text-muted">
                Developers and designers, yes. But startups also need writers, marketers, salespeople, accountants and people who just get things done.
              </p>
              <ul className="mt-8 flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <li key={s} className="rounded-full bg-white px-4 py-2 text-sm font-medium ring-1 ring-line">{s}</li>
                ))}
              </ul>
            </div>
            <dl className="card divide-y divide-line self-start">
              {[
                ["5 h", "minimum per week, per startup"],
                ["4", "startups at most at the same time"],
                ["€0", "salary at the start. You earn points instead."],
              ].map(([v, l]) => (
                <div key={l} className="flex items-baseline gap-5 p-6">
                  <dt className="w-20 font-mono text-3xl font-semibold">{v}</dt>
                  <dd className="text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Points */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="rounded-3xl bg-ink p-8 text-white sm:p-12">
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Point system · proposal, open for discussion</p>
            <h2 className="mt-4 text-4xl font-bold">Every hour counts. Fairly.</h2>
            <div className="mt-10 grid items-center gap-3 text-center sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
              <Term title="Points" sub="what you earn" lime />
              <Op>=</Op>
              <Term title="Hours" sub="logged and approved" />
              <Op>×</Op>
              <Term title="Skill" sub="×1.0–2.0, peer-reviewed" />
              <Op>×</Op>
              <Term title="Tenure" sub="×1.0–1.5, grows every 6 active months" />
            </div>
            <p className="mt-8 max-w-2xl text-white/60">
              Leave anytime and keep your points. They keep earning you a share of profit from every startup on the platform.
            </p>
          </div>
        </section>

        {/* Profit */}
        <section id="profit" className="mx-auto max-w-6xl scroll-mt-20 px-6 pb-24">
          <p className="section-label">How profit is shared</p>
          <h2 className="mt-4 mb-12 max-w-3xl text-4xl font-bold sm:text-5xl">40% to the team. 30% to everyone. 30% to growth.</h2>
          <ProfitCalculator />
        </section>

        {/* Bring a startup */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="flex flex-col gap-6 rounded-3xl bg-lime p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest">Already have a startup?</p>
              <p className="mt-3 max-w-xl text-3xl font-bold">Short on time or people? Hand it over and still profit from it.</p>
            </div>
            <a href="#join" className="btn-dark shrink-0 px-5 py-3">Bring your startup</a>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-paper">
          <div className="mx-auto grid max-w-6xl scroll-mt-20 gap-12 px-6 py-24 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <p className="section-label">FAQ</p>
              <h2 className="mt-4 text-4xl font-bold sm:text-5xl">Straight answers.</h2>
            </div>
            <div className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {FAQ.map((f) => (
                <details key={f.q} className="group p-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {f.q}
                    <span className="font-mono text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Join */}
        <section id="join" className="scroll-mt-16 bg-ink text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">Join</p>
              <h2 className="mt-4 text-5xl font-bold">Skills in. Profit out.</h2>
              <p className="mt-5 max-w-sm text-white/65">
                Tell us what you&apos;re good at. An admin reviews every application and sends you a login.
              </p>
            </div>
            <JoinForm />
          </div>
        </section>
      </main>

      <footer className="bg-ink text-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-6 py-8 text-sm">
          <div className="flex items-center gap-4">
            <Logo dark />
            <span>Helsinki region · Europe</span>
          </div>
          <div className="flex gap-5">
            <a href="#join" className="hover:text-white">Contact</a>
            <Link href="/login" className="hover:text-white">Member login</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

function Term({ title, sub, lime }: { title: string; sub: string; lime?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 ${lime ? "bg-lime text-ink" : "bg-white/5 ring-1 ring-white/10"}`}>
      <p className="text-2xl font-bold">{title}</p>
      <p className={`mt-1 text-xs ${lime ? "text-ink/70" : "text-white/55"}`}>{sub}</p>
    </div>
  );
}

function Op({ children }: { children: string }) {
  return <span className="font-mono text-3xl text-white/40">{children}</span>;
}
