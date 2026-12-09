"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Authed } from "@/components/app/AppShell";
import { useSession } from "@/components/AuthProvider";
import { Avatar, Empty, ErrorBox, Field, Loading, Modal, PageHeader, Pills } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { usePaged } from "@/lib/hooks";
import type { CoopEvent, EventKind } from "@/lib/types";

export default function Page() {
  return (
    <Authed>
      <Events />
    </Authed>
  );
}

const KINDS: Record<EventKind, { label: string; tone: string }> = {
  demo_day: { label: "Demo day", tone: "bg-lime" },
  workshop: { label: "Workshop", tone: "bg-ink text-white" },
  meetup: { label: "Meetup", tone: "bg-paper ring-1 ring-line" },
  online: { label: "Online", tone: "bg-lime-soft" },
};

const TZ = "Europe/Helsinki";
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-GB", { timeZone: TZ, ...opts });

function Events() {
  const me = useSession();
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [creating, setCreating] = useState(false);
  const fetcher = useCallback((offset: number, limit: number) => api.events(when, kind === "all" ? undefined : kind, offset, limit), [when, kind]);
  const { data, error, reload, setData, loader } = usePaged(fetcher, 10);
  const [actionError, setActionError] = useState<string | null>(null);

  const rsvp = (e: CoopEvent, change: { going?: boolean; remind?: boolean }) => {
    setActionError(null);
    // Optimistic: flip it now, reload to get the real counts.
    setData((list) =>
      list?.map((x) =>
        x.id === e.id
          ? {
              ...x,
              goingByYou: change.going ?? x.goingByYou,
              remindYou: change.remind ?? x.remindYou,
              going: x.going + (change.going === undefined ? 0 : change.going ? 1 : -1),
            }
          : x,
      ) ?? null,
    );
    api.rsvp(e.id, change).then(() => reload(), (err: Error) => {
      setActionError(err.message);
      void reload();
    });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Meet the cooperative"
        title="Events"
        actions={me.role !== "observer" && <button onClick={() => setCreating(true)} className="btn-dark">+ Create event</button>}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Pills options={[{ id: "upcoming", label: "Upcoming" }, { id: "past", label: "Past" }]} value={when} onChange={setWhen} />
        <Pills
          options={[{ id: "all", label: "All" }, ...(Object.keys(KINDS) as EventKind[]).map((k) => ({ id: k, label: KINDS[k].label }))]}
          value={kind}
          onChange={setKind}
        />
      </div>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty>No {when} events{kind === "all" ? "" : ` of this kind`}.</Empty>}
      <div className="space-y-3">
        {data?.map((e) => (
          <article key={e.id} className="card flex flex-wrap gap-5 p-5">
            <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-ink py-2 text-white">
              <span className="font-mono text-[11px] uppercase text-lime">{fmt(e.startsAt, { month: "short" })}</span>
              <span className="text-2xl font-bold">{fmt(e.startsAt, { day: "numeric" })}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className={`rounded-md px-2 py-0.5 font-semibold text-ink ${KINDS[e.kind].tone} ${e.kind === "workshop" ? "!text-white" : ""}`}>{KINDS[e.kind].label}</span>
                <span>
                  {fmt(e.startsAt, { weekday: "short", hour: "2-digit", minute: "2-digit" })}–{fmt(e.endsAt, { hour: "2-digit", minute: "2-digit" })} · {e.location}
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-bold">{e.title}</h2>
              <p className="text-sm text-muted">{e.description}</p>
              <p className="mt-1 text-xs text-muted">
                Hosted by {e.host.id === me.id ? "you" : e.host.name}
                {e.linkHref && (
                  <> · <Link href={e.linkHref} className="font-semibold text-ink underline">{e.linkLabel ?? "More"}</Link></>
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="flex -space-x-2">
                  {e.attendees.map((a) => <Avatar key={a.name} initials={a.initials} size="sm" dark={a.isYou} title={a.name} />)}
                </span>
                <span className="text-xs text-muted">{e.going} going</span>
              </div>
            </div>
            {when === "upcoming" && (
              <div className="flex w-full flex-col gap-2 sm:w-44">
                <button onClick={() => rsvp(e, { going: !e.goingByYou })} className={e.goingByYou ? "btn-lime" : "btn-dark"}>
                  {e.goingByYou ? "You're going ✓" : "I'm going"}
                </button>
                <a href={api.eventIcsUrl(e.id)} className="btn-line text-center">Add to calendar</a>
                <button onClick={() => rsvp(e, { remind: !e.remindYou })} className="text-xs text-muted underline hover:text-ink">
                  {e.remindYou ? "Reminder on Discord ✓" : "Remind me on Discord"}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      <LoadMore {...loader} noun="events" />
      <CreateEvent open={creating} onClose={() => setCreating(false)} onCreated={() => void reload()} />
    </div>
  );
}

function CreateEvent({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal open={open} onClose={onClose} title="Create an event">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const get = (k: string) => String(f.get(k) ?? "").trim();
          const date = get("date");
          // Times are entered as local browser time and sent with their offset.
          const iso = (time: string) => new Date(`${date}T${time}`).toISOString();
          setError(null);
          api
            .createEvent({ title: get("title"), kind: get("kind"), description: get("description"), location: get("location"), startsAt: iso(get("start")), endsAt: iso(get("end")) })
            .then(
              () => {
                onCreated();
                onClose();
              },
              (err: Error) => setError(err.message),
            );
        }}
        className="space-y-3"
      >
        <Field label="Title"><input name="title" required maxLength={120} className="input" /></Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Kind">
            <select name="kind" className="input">
              {(Object.keys(KINDS) as EventKind[]).map((k) => <option key={k} value={k}>{KINDS[k].label}</option>)}
            </select>
          </Field>
          <Field label="Where"><input name="location" required maxLength={120} placeholder="Online, Discord, a city…" className="input" /></Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Date"><input name="date" type="date" required className="input" /></Field>
          <Field label="Starts"><input name="start" type="time" required className="input" /></Field>
          <Field label="Ends"><input name="end" type="time" required className="input" /></Field>
        </div>
        <Field label="What happens"><textarea name="description" required maxLength={1000} rows={3} className="input" /></Field>
        {error && <ErrorBox error={error} />}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-line">Cancel</button>
          <button className="btn-dark">Create event</button>
        </div>
      </form>
    </Modal>
  );
}
