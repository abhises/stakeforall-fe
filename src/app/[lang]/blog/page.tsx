import { SubscribeBand } from "@/components/public/blog";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { getT, pageMetadata } from "@/i18n/server";
import { BlogList } from "./BlogList";

export async function generateMetadata() {
  return pageMetadata("/blog", "Blog", "Notes from the build: what we learn while testing startups in 6-month sprints.");
}

export default async function BlogPage() {
  const t = await getT();
  return (
    <>
      <SiteHeader active="blog" />
      <main>
        <section className="bg-ink text-white">
          <div className="mx-auto grid grid-cols-1 max-w-6xl gap-8 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-end lg:gap-16">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-lime">{t("Blog")}</p>
              <h1 className="mt-5 text-4xl leading-[1.05] font-bold sm:text-6xl">{t("Notes from the build.")}</h1>
            </div>
            <p className="text-lg leading-relaxed text-white/70">
              {t("What we learn while testing startups in 6-month sprints: what worked, what failed, and what we'd do differently.")}
            </p>
          </div>
        </section>
        <BlogList />
        <SubscribeBand />
      </main>
      <SiteFooter />
    </>
  );
}
