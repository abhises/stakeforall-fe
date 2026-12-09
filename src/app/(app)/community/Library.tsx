"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useSession } from "@/components/AuthProvider";
import { Empty, ErrorBox, Field, Loading, Modal, Pills } from "@/components/ui";
import { api } from "@/lib/api";
import { longDate } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import type { CoopDocument, Tool } from "@/lib/types";

// ---------- marketplace ----------

export function Marketplace() {
  const me = useSession();
  const { data, error, reload } = useResource(api.offers);
  const [offering, setOffering] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Startups sell to each other at member prices. Money stays inside the cooperative.</p>
        {me.myProjects.length > 0 && <button onClick={() => setOffering(true)} className="btn-dark">+ Offer a service</button>}
      </div>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty>No offers yet.</Empty>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {data?.map((o) => (
          <article key={o.id} className="card flex flex-col p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              <Link href={`/projects/${o.project.slug}`} className="hover:text-ink">{o.project.name}</Link> · offered by {o.offeredBy.name}
            </p>
            <h3 className="mt-1.5 text-lg font-bold">{o.title}</h3>
            <p className="flex-1 text-sm text-muted">{o.description}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="rounded-md bg-lime-soft px-2 py-0.5 text-xs font-semibold">{o.price}</span>
              <span className="flex items-center gap-2">
                {o.requests > 0 && <span className="text-xs text-muted">{o.requests} requested</span>}
                <button
                  onClick={() => {
                    setActionError(null);
                    api.requestOffer(o.id).then(() => reload(), (e: Error) => setActionError(e.message));
                  }}
                  className={o.requestedByYou ? "btn-lime py-1.5" : "btn-line py-1.5"}
                >
                  {o.requestedByYou ? "Requested ✓" : "Request"}
                </button>
              </span>
            </div>
          </article>
        ))}
      </div>
      <Modal open={offering} onClose={() => setOffering(false)} title="Offer a service">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const get = (k: string) => String(f.get(k) ?? "").trim();
            setFormError(null);
            api.createOffer({ project: get("project"), title: get("title"), description: get("description"), price: get("price") }).then(
              () => {
                setOffering(false);
                return reload();
              },
              (err: Error) => setFormError(err.message),
            );
          }}
          className="space-y-3"
        >
          <Field label="From">
            <select name="project" className="input">
              {me.myProjects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="What you offer"><input name="title" required maxLength={100} className="input" /></Field>
          <Field label="Details"><textarea name="description" required maxLength={300} rows={3} className="input" /></Field>
          <Field label="Price for members" hint="e.g. Free for members, 50% off: €450"><input name="price" required maxLength={40} className="input" /></Field>
          {formError && <ErrorBox error={formError} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOffering(false)} className="btn-line">Cancel</button>
            <button className="btn-dark">Publish offer</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

// ---------- tools library ----------

type Category = "all" | Tool["category"];

export function ToolsLibrary() {
  const [category, setCategory] = useState<Category>("all");
  const fetcher = useCallback(() => api.tools(category === "all" ? undefined : category), [category]);
  const { data, error, reload } = useResource(fetcher);
  const [actionError, setActionError] = useState<string | null>(null);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pills
          options={[
            { id: "all", label: "All" },
            { id: "design", label: "Design" },
            { id: "build", label: "Build" },
            { id: "grow", label: "Grow" },
            { id: "run", label: "Run" },
          ]}
          value={category}
          onChange={setCategory}
        />
        <p className="text-sm text-muted">Shared paid plans. Ask for a seat instead of buying your own.</p>
      </div>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {error && <ErrorBox error={error} onRetry={() => void reload()} />}
      {!data && !error && <Loading />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((t) => (
          <article key={t.id} className="card flex flex-col p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-ink font-bold text-lime">{t.name[0]}</span>
              <span>
                <h3 className="font-bold">{t.name}</h3>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{t.category}</span>
              </span>
            </div>
            <p className="mt-3 flex-1 text-sm">{t.description}</p>
            <p className="mt-1 text-xs text-muted">{t.plan}</p>
            <div className="mt-4">
              {t.access === "granted" ? (
                <span className="inline-block rounded-md bg-lime px-2.5 py-1 text-xs font-semibold">You have access</span>
              ) : (
                <button
                  onClick={() => {
                    setActionError(null);
                    api.requestSeat(t.id).then(() => reload(), (e: Error) => setActionError(e.message));
                  }}
                  className={t.access === "requested" ? "btn-line py-1.5" : "btn-dark py-1.5"}
                  title={t.access === "requested" ? "Click to cancel the request" : undefined}
                >
                  {t.access === "requested" ? "Seat requested ✓" : "Request a seat"}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

// ---------- documents ----------

export function Documents({ onChange }: { onChange: () => void }) {
  const { data, error, reload } = useResource(api.documents);
  const [open, setOpen] = useState<{ title: string; subtitle: string; body: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const view = (d: CoopDocument) => {
    setActionError(null);
    api.document(d.id).then(setOpen, (e: Error) => setActionError(e.message));
  };
  const download = (d: CoopDocument) => {
    setActionError(null);
    api.document(d.id).then(
      (doc) => {
        const url = URL.createObjectURL(new Blob([doc.body], { type: "text/plain;charset=utf-8" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: `${doc.title.replace(/[^\w-]+/g, "-").toLowerCase()}.txt` });
        a.click();
        URL.revokeObjectURL(url);
      },
      (e: Error) => setActionError(e.message),
    );
  };
  const sign = (d: CoopDocument) => {
    setActionError(null);
    api.signDocument(d.id).then(
      () => {
        onChange();
        return reload();
      },
      (e: Error) => setActionError(e.message),
    );
  };

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;

  const platform = data.filter((d) => !d.project);
  const byStartup = new Map<string, CoopDocument[]>();
  for (const d of data.filter((x) => x.project)) {
    const key = d.project!.name;
    byStartup.set(key, [...(byStartup.get(key) ?? []), d]);
  }

  const row = (d: CoopDocument) => {
    const needsSig = d.requiresSignature && !d.signedAt;
    return (
      <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
        <span className="min-w-0 flex-1">
          <button onClick={() => view(d)} className="block text-left font-semibold hover:underline">{d.title}</button>
          <span className="text-xs text-muted">{d.subtitle}</span>
        </span>
        {needsSig ? (
          <span className="rounded-md bg-alert px-2 py-0.5 text-xs font-semibold text-alert-ink">Needs your signature</span>
        ) : d.signedAt ? (
          <span className="text-xs text-muted">Signed {longDate(d.signedAt)}</span>
        ) : (
          <span className="text-xs text-muted">For reading</span>
        )}
        <button onClick={() => download(d)} className="btn-line px-3 py-1 text-xs">Download</button>
        {needsSig && <button onClick={() => sign(d)} className="btn-lime px-3 py-1 text-xs">Sign</button>}
      </li>
    );
  };

  return (
    <>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      <section className="card overflow-hidden">
        <h2 className="px-5 pt-5 pb-3 font-bold">Platform documents</h2>
        <ul className="divide-y divide-line border-t border-line">{platform.map(row)}</ul>
      </section>
      {[...byStartup.entries()].map(([name, docs]) => (
        <section key={name} className="card mt-4 overflow-hidden">
          <h2 className="px-5 pt-5 pb-3 font-bold">{name}</h2>
          <ul className="divide-y divide-line border-t border-line">{docs.map(row)}</ul>
        </section>
      ))}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        <p className="mb-3 text-xs text-muted">{open?.subtitle}</p>
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{open?.body}</pre>
      </Modal>
    </>
  );
}
