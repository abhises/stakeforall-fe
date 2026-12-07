import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { InvestorRoomView } from "./InvestorRoomView";

export default function InvestorRoomPage({ params }: PageProps<"/[lang]/s/[slug]/investors">) {
  return (
    <Suspense fallback={<Loading />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: PageProps<"/[lang]/s/[slug]/investors">["params"] }) {
  const { slug } = await params;
  return <InvestorRoomView slug={slug} />;
}
