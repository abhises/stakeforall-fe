import { Suspense } from "react";
import { SubscribeBand } from "@/components/public/blog";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { Loading } from "@/components/ui";
import { PostView } from "./PostView";

export default function BlogPostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <>
      <SiteHeader active="blog" />
      <main>
        <Suspense fallback={<Loading />}>
          <Resolved params={params} />
        </Suspense>
        <SubscribeBand />
      </main>
      <SiteFooter />
    </>
  );
}

async function Resolved({ params }: { params: PageProps<"/[lang]/blog/[slug]">["params"] }) {
  const { slug } = await params;
  return <PostView slug={slug} />;
}
