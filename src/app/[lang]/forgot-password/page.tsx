import { AuthPage } from "@/components/public/AuthPage";
import { getT, pageMetadata } from "@/i18n/server";
import { ForgotForm } from "./ForgotForm";

export async function generateMetadata() {
  return pageMetadata("/forgot-password", "Forgot password");
}

export default async function Page() {
  const t = await getT();
  return (
    <AuthPage title={t("Forgot your password?")} intro={t("Enter your email and we'll send you a link to choose a new one.")}>
      <ForgotForm />
    </AuthPage>
  );
}
