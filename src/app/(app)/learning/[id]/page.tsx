import { Suspense } from "react";
import { Authed } from "@/components/app/AppShell";
import { Loading } from "@/components/ui";
import { PostView } from "./PostView";

export default function LearningPostPage({ params }: PageProps<"/learning/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/learning/[id]">["params"] }) {
  const { id } = await params;
  return (
    <Authed>
      <PostView id={id} />
    </Authed>
  );
}
