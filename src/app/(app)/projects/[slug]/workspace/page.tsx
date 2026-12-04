import { Suspense } from "react";
import { Authed } from "@/components/app/AppShell";
import { Loading } from "@/components/ui";
import { WorkspaceView } from "./WorkspaceView";

export default function WorkspacePage({ params }: PageProps<"/projects/[slug]/workspace">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/projects/[slug]/workspace">["params"] }) {
  const { slug } = await params;
  return (
    <Authed>
      <WorkspaceView slug={slug} />
    </Authed>
  );
}
