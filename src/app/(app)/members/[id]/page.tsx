import { Suspense } from "react";
import { Authed } from "@/components/app/AppShell";
import { Loading } from "@/components/ui";
import { MemberProfile } from "./MemberProfile";

export default function MemberPage({ params }: PageProps<"/members/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/members/[id]">["params"] }) {
  const { id } = await params;
  return (
    <Authed>
      <MemberProfile id={id} />
    </Authed>
  );
}
