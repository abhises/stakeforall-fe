import { Suspense } from "react";
import { Authed } from "@/components/app/AppShell";
import { Loading } from "@/components/ui";
import { ProjectView } from "./ProjectView";

export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/projects/[slug]">["params"] }) {
  const { slug } = await params;
  return (
    <Authed>
      <ProjectView slug={slug} />
    </Authed>
  );
}
