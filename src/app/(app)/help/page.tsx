"use client";

import { Authed } from "@/components/app/AppShell";
import { PageHeader } from "@/components/ui";
import { Help } from "../community/Help";

export default function Page() {
  return (
    <Authed>
      <div className="mx-auto max-w-5xl">
        <PageHeader eyebrow="Cooperative" title="Help requests" />
        <div className="mt-6">
          <Help />
        </div>
      </div>
    </Authed>
  );
}
