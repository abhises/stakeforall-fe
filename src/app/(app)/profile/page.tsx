"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Authed } from "@/components/app/AppShell";
import { useAuth, useSession } from "@/components/AuthProvider";
import { LanguagesField, type LanguageLevel, type SpokenLanguage } from "@/components/app/LanguagesField";
import { Avatar, ErrorBox, Field, PageHeader, PasswordInput } from "@/components/ui";
import { api } from "@/lib/api";
import { ALL_SKILLS } from "@/lib/format";

export default function Page() {
  return (
    <Authed>
      <ProfilePage />
    </Authed>
  );
}

/** Shrink a picked image to a 400px square JPEG in the browser, so uploads stay small. */
async function toSquareJpeg(file: File, size = 400): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't resize images");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read that image"))), "image/jpeg", 0.88),
  );
}

function ProfilePage() {
  const me = useSession();
  const { refresh } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [skills, setSkills] = useState<string[]>(me.skills.map((s) => s.skill));
  // Languages saved before levels existed count as "professional" until the member picks one.
  const [languages, setLanguages] = useState<SpokenLanguage[]>(() =>
    me.languages.map((name) => ({ name, level: (me.languageLevels?.[name] as LanguageLevel | undefined) ?? "professional" })),
  );
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const toggle = (s: string) => {
    setSaved(false);
    setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  };
  // Keep skills the member already has even if they're no longer offered (e.g. Design).
  const options = [...new Set([...ALL_SKILLS, ...me.skills.map((s) => s.skill)])];

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Pick an image file");
      await api.uploadAvatar(await toSquareJpeg(file));
      await refresh();
    } catch (e) {
      setPhotoError((e as Error).message);
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removePhoto() {
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      await api.removeAvatar();
      await refresh();
    } catch (e) {
      setPhotoError((e as Error).message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      if (skills.length === 0) throw new Error("Pick at least one skill");
      await api.updateMe({
        firstName: String(f.get("firstName")),
        lastName: String(f.get("lastName")),
        headline: String(f.get("headline")),
        bio: String(f.get("bio")),
        funTitle: String(f.get("funTitle")),
        linkedinUrl: String(f.get("linkedinUrl")),
        discordUsername: String(f.get("discordUsername")),
        showOnAbout: f.get("showOnAbout") === "on",
        freeHours: Number(f.get("freeHours")),
        languages,
        skills,
      });
      await refresh();
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Your profile"
        title="About you"
        actions={<Link href={`/members/${me.id}`} className="btn-line">See how others see it</Link>}
      />

      <section className="card flex flex-wrap items-center gap-5 p-6">
        <Avatar initials={me.initials} src={me.avatarUrl} size="xl" dark title={me.name} />
        <div className="flex-1">
          <p className="font-semibold">Profile picture</p>
          <p className="mt-0.5 text-sm text-muted">A square photo works best. It&apos;s cropped to a circle.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={photoBusy} className="btn-dark">
              {photoBusy ? "Saving…" : me.avatarUrl ? "Change picture" : "Upload picture"}
            </button>
            {me.avatarUrl && (
              <button type="button" onClick={() => void removePhoto()} disabled={photoBusy} className="btn-line">
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void pickPhoto(e.target.files?.[0])}
          />
          {photoError && <div className="mt-3"><ErrorBox error={photoError} /></div>}
        </div>
      </section>

      <form onSubmit={save} onChange={() => setSaved(false)} className="card mt-6 space-y-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name">
            <input name="firstName" required maxLength={40} defaultValue={me.firstName} className="input" autoComplete="given-name" />
          </Field>
          <Field label="Last name">
            <input name="lastName" maxLength={40} defaultValue={me.lastName} className="input" autoComplete="family-name" />
          </Field>
        </div>
        <Field label="Headline" hint="One line, e.g. “Backend developer, loves payments”.">
          <input name="headline" maxLength={120} defaultValue={me.headline} className="input" />
        </Field>

        <Field label="About you" hint="What you've done, what you want to learn, what kind of startups excite you.">
          <textarea name="bio" rows={6} maxLength={2000} defaultValue={me.bio} className="input" />
        </Field>

        <fieldset>
          <legend className="label">Your skills</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={skills.includes(s)}
                onClick={() => toggle(s)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors ${
                  skills.includes(s) ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:bg-paper"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>

        <LanguagesField value={languages} onChange={setLanguages} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Hours free a week" hint="For new startups. Shown in the member directory.">
            <input name="freeHours" type="number" min={0} max={60} defaultValue={me.freeHours} required className="input" />
          </Field>
          <Field label="Discord username" hint="Team chat happens in Discord. Admins use it to add you to startup channels.">
            <input name="discordUsername" maxLength={37} defaultValue={me.discordUsername} className="input" placeholder="e.g. anna_h" autoComplete="off" />
          </Field>
        </div>

        <fieldset className="rounded-xl bg-paper p-4">
          <legend className="sr-only">About us page</legend>
          <label className="flex items-start gap-3">
            <input name="showOnAbout" type="checkbox" defaultChecked={me.showOnAbout} className="mt-1 accent-ink" />
            <span>
              <span className="font-semibold">Show me on the public About us page</span>
              <span className="block text-sm text-muted">Your name, picture, fun title and LinkedIn. Anyone can see that page.</span>
            </span>
          </label>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Fun title" hint="Official titles are boring. E.g. “Chief bug whisperer”.">
              <input name="funTitle" maxLength={40} defaultValue={me.funTitle} className="input" />
            </Field>
            <Field label="LinkedIn (optional)">
              <input name="linkedinUrl" type="url" maxLength={200} defaultValue={me.linkedinUrl} className="input" placeholder="https://www.linkedin.com/in/…" />
            </Field>
          </div>
        </fieldset>

        <p className="text-sm text-muted">
          Email: <span className="font-medium text-ink">{me.email}</span> · ask an admin to change it.
        </p>

        {error && <ErrorBox error={error} />}
        <div className="flex items-center gap-3">
          <button disabled={busy} className="btn-dark">{busy ? "Saving…" : "Save profile"}</button>
          {saved && <span className="text-sm font-medium text-lime-deep">Saved.</span>}
        </div>
      </form>
      <ChangePassword email={me.email} />
    </div>
  );
}

function ChangePassword({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const next = String(f.get("newPassword"));
    setDone(false);
    if (next !== String(f.get("confirm"))) return setError("The two new passwords don't match");
    setBusy(true);
    setError(null);
    try {
      await api.changePassword(String(f.get("currentPassword")), next);
      formEl.reset();
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
      <div>
        <h2 className="text-lg font-bold">Change password</h2>
        <p className="text-sm text-muted">You&apos;ll stay logged in here; other devices are logged out.</p>
      </div>
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <div>
        <label htmlFor="currentPassword" className="label">Current password</label>
        <PasswordInput id="currentPassword" name="currentPassword" required autoComplete="current-password" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="newPassword" className="label">New password</label>
          <PasswordInput id="newPassword" name="newPassword" required minLength={8} maxLength={200} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">Type it again</label>
          <PasswordInput id="confirmPassword" name="confirm" required minLength={8} maxLength={200} autoComplete="new-password" />
        </div>
      </div>
      {error && <ErrorBox error={error} />}
      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn-dark">{busy ? "Saving…" : "Change password"}</button>
        {done && <span className="text-sm font-medium text-lime-deep">Password changed.</span>}
      </div>
    </form>
  );
}
