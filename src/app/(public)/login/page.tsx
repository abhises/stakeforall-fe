import type { Metadata } from "next";
import { LoginForm, PlatformStats } from "./LoginForm";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Member login" };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-bold">Member login</h1>
          <p className="mt-2 text-muted">Track your startups, milestones and points.</p>
          <LoginForm />
        </div>
      </div>
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <p className="font-mono text-xs uppercase tracking-widest text-lime">A startup cooperative</p>
        <div>
          <h2 className="max-w-md text-5xl leading-tight font-bold">Many startups. One shared upside.</h2>
          <PlatformStats />
        </div>
        <p className="text-sm text-white/50">Helsinki region · Europe</p>
      </div>
    </div>
  );
}
