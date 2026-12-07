import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { ProjectsList } from "./ProjectsList";

export const metadata: Metadata = {
  title: "Our projects",
  description: "The startups Stakeforall members are building right now. Follow along, join a team, or back one as an investor.",
};

export default function OurProjectsPage() {
  return (
    <>
      <SiteHeader active="projects" />
      <main>
        <ProjectsList />
        <CtaBand title="Got an idea for the next one?" text="Join and pitch it to all members. The best ideas get a team and a sprint.">
          <Link href="/#join" className="btn-dark px-5 py-3">Join and pitch</Link>
          <Link href="/investors" className="btn rounded-xl px-5 py-3 ring-1 ring-ink hover:bg-ink/5">Invest in a project</Link>
        </CtaBand>
      </main>
      <SiteFooter />
    </>
  );
}
