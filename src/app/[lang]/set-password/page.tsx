import { Suspense } from "react";
import { pageMetadata } from "@/i18n/server";
import { SetPasswordForm } from "./SetPasswordForm";

export async function generateMetadata() {
  return { ...(await pageMetadata("/set-password", "Set your password")), robots: { index: false } };
}

export default function Page() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}
