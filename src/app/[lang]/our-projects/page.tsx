import Link from "next/link";
import { CtaBand, SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { getT, pageMetadata } from "@/i18n/server";
import { ProjectsList } from "./ProjectsList";

export async function generateMetadata() {
  return pageMetadata("/our-projects", "Our projects", "The startups Stakeforall members are building right now. Follow along, join a team, or back one as an investor.");
}

export default async function OurProjectsPage() {
  const t = await getT();
  return (
    <>
      <SiteHeader active="projects" />
      <main>
        <ProjectsList />
        <CtaBand title={t("Got an idea for the next one?")} text={t("Join and pitch it to all members. The best ideas get a team and 6 months to prove themselves.")}>
          <Link href="/#join" className="btn-dark px-5 py-3">{t("Join and pitch")}</Link>
          <Link href="/investors" className="btn rounded-xl px-5 py-3 ring-1 ring-ink hover:bg-ink/5">{t("Invest in a project")}</Link>
        </CtaBand>
      </main>
      <SiteFooter />
    </>
  );
}
