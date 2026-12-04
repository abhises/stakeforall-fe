import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";

/** Black top bar for pages anyone can open (startup pages, investor rooms). */
export function PublicBar({ children }: { children?: ReactNode }) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Logo dark />
        <div className="flex flex-wrap items-center gap-2">
          {children}
          <Link href="/#join" className="btn-lime">Join Stakeforall</Link>
        </div>
      </div>
    </header>
  );
}
