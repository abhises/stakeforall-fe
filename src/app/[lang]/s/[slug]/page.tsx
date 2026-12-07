import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { PublicStartupView } from "./PublicStartupView";

export default function PublicStartupPage({ params }: PageProps<"/[lang]/s/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/[lang]/s/[slug]">["params"] }) {
  const { slug } = await params;
  return <PublicStartupView slug={slug} />;
}
