import { LoginForm, PlatformStats } from "./LoginForm";
import Link from "next/link";
import { LanguageSwitch } from "@/components/public/LanguageSwitch";
import { Logo } from "@/components/ui";
import { getT, pageMetadata } from "@/i18n/server";

export async function generateMetadata() {
  return pageMetadata("/login", "Member login");
}

export default async function LoginPage() {
  const t = await getT();
  return (
    <div className="grid grid-cols-1 min-h-screen lg:grid-cols-2">
      <div className="flex min-h-dvh flex-col px-5 py-5 sm:px-12 sm:py-8">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-3">
            <LanguageSwitch light />
            <Link href="/" className="text-sm text-muted hover:text-ink">
              <span aria-hidden>← </span>{t("Back to site")}
            </Link>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 sm:py-12">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-widest text-lime-deep lg:hidden">{t("A startup cooperative")}</p>
          <h1 className="text-2xl font-bold sm:text-3xl">{t("Member login")}</h1>
          <p className="mt-2 text-sm text-muted sm:text-base">{t("Track your startups, milestones and points.")}</p>
          <LoginForm />
        </div>
        <p className="text-center text-xs text-muted lg:hidden">{t("Helsinki region · Europe")}</p>
      </div>
      <div className="sticky top-0 hidden h-screen flex-col justify-between bg-ink p-10 text-white lg:flex xl:p-12">
        <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("A startup cooperative")}</p>
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-bold xl:text-5xl">{t("Many startups. One shared upside.")}</h2>
          <PlatformStats />
        </div>
        <p className="text-sm text-white/50">{t("Helsinki region · Europe")}</p>
      </div>
    </div>
  );
}
