"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { AuthPage } from "@/components/public/AuthPage";
import { ErrorBox, Loading, PasswordInput } from "@/components/ui";
import { useT } from "@/i18n/client";
import { api } from "@/lib/api";

type Info = { purpose: "welcome" | "reset"; name: string; email: string };

/** Opened from the welcome or "reset password" email. */
export function SetPasswordForm() {
  const t = useT();
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const { setSession } = useAuth();
  const [info, setInfo] = useState<Info | null>(null);
  const [linkError, setLinkError] = useState<string | null>(token ? null : t("This link is incomplete. Open it again from your email."));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.passwordToken(token).then(setInfo, (e: Error) => setLinkError(e.message));
  }, [token]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) return setError(t("The two passwords don't match"));
    setBusy(true);
    setError(null);
    try {
      const s = await api.setPassword(token, password);
      setSession(s);
      router.replace(info?.purpose === "welcome" ? "/profile" : "/members");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (linkError)
    return (
      <AuthPage title={t("This link doesn't work")}>
        <div className="mt-6 space-y-4">
          <ErrorBox error={linkError} />
          <Link href="/forgot-password" className="btn-dark block w-full py-3 text-center">
            {t("Send me a new link")}
          </Link>
        </div>
      </AuthPage>
    );
  if (!info) return <AuthPage title={t("Set your password")}><Loading /></AuthPage>;

  const welcome = info.purpose === "welcome";
  return (
    <AuthPage
      title={welcome ? t("Welcome, {name}!", { name: info.name.split(" ")[0] ?? "" }) : t("Choose a new password")}
      intro={welcome ? t("Set a password for {email}. You'll use it with this email to log in.", { email: info.email }) : t("For {email}.", { email: info.email })}
    >
      <form onSubmit={submit} className="mt-6 space-y-4 sm:mt-8">
        <input type="email" name="username" value={info.email} autoComplete="username" readOnly hidden />
        <div>
          <label htmlFor="password" className="label">{t("New password")}</label>
          <PasswordInput id="password" name="password" required minLength={8} maxLength={200} autoComplete="new-password" />
          <p className="mt-1 text-xs text-muted">{t("At least 8 characters.")}</p>
        </div>
        <div>
          <label htmlFor="confirm" className="label">{t("Type it again")}</label>
          <PasswordInput id="confirm" name="confirm" required minLength={8} maxLength={200} autoComplete="new-password" />
        </div>
        {error && <ErrorBox error={error} />}
        <button disabled={busy} className="btn-dark w-full py-3">
          {busy ? t("Saving…") : welcome ? t("Set password and log in") : t("Save and log in")}
        </button>
      </form>
    </AuthPage>
  );
}
