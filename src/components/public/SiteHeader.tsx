import Link from "next/link";
import { Logo } from "@/components/ui";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#profit", label: "Profit" },
  { href: "/#faq", label: "FAQ" },
  { href: "/about", label: "About us" },
];

/** The black top bar of the public website (landing page and About us). */
export function SiteHeader({ active }: { active?: "about" }) {
  const cls = (href: string) =>
    href === "/about" && active === "about"
      ? "text-white underline decoration-lime decoration-2 underline-offset-8"
      : "hover:text-white";
  return (
    <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4">
        <Logo dark />
        <div className="hidden items-center gap-7 text-sm text-white/70 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={cls(l.href)}>{l.label}</Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn rounded-lg px-3 py-1.5 text-white ring-1 ring-white/30 hover:bg-white/10">
            <span className="sm:hidden">Log in</span>
            <span className="hidden sm:inline">Member login</span>
          </Link>
          <Link href="/#join" className="btn-lime rounded-lg px-3 py-1.5">Join</Link>
        </div>
      </nav>
      <div className="flex justify-center gap-5 border-t border-white/10 px-4 py-2 text-xs text-white/70 md:hidden">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={cls(l.href)}>{l.label}</Link>
        ))}
      </div>
    </header>
  );
}
