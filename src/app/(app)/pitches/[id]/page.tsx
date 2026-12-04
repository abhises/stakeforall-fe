import { Suspense } from "react";
import { Authed } from "@/components/app/AppShell";
import { Loading } from "@/components/ui";
import { PitchView } from "./PitchView";

export default function PitchPage({ params }: PageProps<"/pitches/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/pitches/[id]">["params"] }) {
  const { id } = await params;
  return (
    <Authed>
      <PitchView id={id} />
    </Authed>
  );
}
