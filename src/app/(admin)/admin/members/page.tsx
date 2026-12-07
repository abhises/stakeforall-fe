"use client";

import { useCallback, useState } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { useSession } from "@/components/AuthProvider";
import { Avatar, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { LoadMore } from "@/components/InfiniteList";
import { api } from "@/lib/api";
import { num } from "@/lib/format";
import { usePaged } from "@/lib/hooks";

export default function Page() {
  return (
    <AdminOnly>
      <Members />
    </AdminOnly>
  );
}

function Members() {
  const me = useSession();
  const [q, setQ] = useState("");
  const fetcher = useCallback((offset: number, limit: number) => api.adminMembers(q.trim() || undefined, offset, limit), [q]);
  const { data, error, reload, loader, total } = usePaged(fetcher);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; link?: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const act = (fn: () => Promise<unknown>) => {
    setActionError(null);
    setNotice(null);
    fn().then(reload, (e: Error) => setActionError(e.message));
  };
  const sendLink = (id: string, name: string) =>
    act(async () => {
      const r = await api.sendPasswordLink(id);
      setNotice(
        r.emailSent
          ? { text: `Emailed ${name} a link to set a new password.` }
          : { text: `The email to ${name} couldn't be sent. Send them this link yourself (it works once, for 2 hours):`, link: r.setupUrl ?? undefined },
      );
    });
  const remove = (id: string, name: string) =>
    act(async () => {
      setConfirmDelete(null);
      const r = await api.deleteMember(id);
      setNotice({
        text:
          r.mode === "removed"
            ? `${name} was deleted.`
            : `${name} was deleted. They had logged hours or votes, so those stay on the startups as "Deleted member"; their name, email and profile are gone.`,
      });
    });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin area" title="Members" />
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      {notice && (
        <div className="mb-4 rounded-xl bg-lime/40 p-4 text-sm">
          <p className="font-semibold">{notice.text}</p>
          {notice.link && <p className="mt-2 break-all font-mono text-xs"><span className="rounded bg-white px-1.5 py-0.5">{notice.link}</span></p>}
          <button onClick={() => setNotice(null)} className="mt-2 text-sm font-semibold underline">Done</button>
        </div>
      )}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h2 className="text-lg font-bold">All members · {data ? total : "…"}</h2>
            <p className="text-sm text-muted">Change a role to change what that person can do. See Roles &amp; permissions.</p>
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or skill" className="input w-full sm:w-64" aria-label="Search members" />
        </div>
        {error && <div className="p-5"><ErrorBox error={error} /></div>}
        {!data && !error && <Loading />}
        {data && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Member</th>
                  <th className="th">Role</th>
                  <th className="th">Leads</th>
                  <th className="th text-right">Startups</th>
                  <th className="th text-right">Points</th>
                  <th className="th text-right">Status</th>
                  <th className="th text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.id} className={m.suspended ? "opacity-60" : ""}>
                    <td className="td">
                      <span className="flex items-center gap-3">
                        <Avatar initials={m.initials} size="sm" dark={m.id === me.id} />
                        <span>
                          <span className="block font-semibold">{m.name}</span>
                          <span className="block text-xs text-muted">{m.skills.slice(0, 2).map((s) => s.skill).join(", ") || "No skills listed"}</span>
                        </span>
                      </span>
                    </td>
                    <td className="td">
                      <select
                        value={m.role}
                        disabled={m.id === me.id}
                        onChange={(e) => act(() => api.updateMember(m.id, { role: e.target.value }))}
                        className={`rounded-lg px-2 py-1 text-xs font-semibold outline-none ring-1 ring-line ${m.role === "admin" ? "bg-lime" : m.leadOn.length ? "bg-paper" : "bg-white"}`}
                        aria-label={`Role of ${m.name}`}
                      >
                        <option value="admin">Admin</option>
                        <option value="member">{m.leadOn.length ? "Project lead" : "Member"}</option>
                        <option value="observer">Observer</option>
                      </select>
                    </td>
                    <td className="td text-muted">{m.leadOn.join(", ") || "—"}</td>
                    <td className="td text-right font-mono">{m.startupCount}/{m.maxStartups}</td>
                    <td className="td text-right font-mono">{num(m.lifetimePoints)}</td>
                    <td className="td text-right">
                      {m.id === me.id ? (
                        <span className="font-mono text-[11px] text-muted">YOU</span>
                      ) : (
                        <button
                          onClick={() => act(() => api.updateMember(m.id, { suspended: !m.suspended }))}
                          title={m.suspended ? "Restore access" : "Suspend: logs them out and blocks login"}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold ring-1 ${m.suspended ? "bg-alert text-alert-ink ring-alert" : "ring-line hover:bg-paper"}`}
                        >
                          {m.suspended ? "Suspended" : "Active"}
                        </button>
                      )}
                    </td>
                    <td className="td text-right whitespace-nowrap">
                      {m.id !== me.id &&
                        (confirmDelete === m.id ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="text-xs text-muted">Delete {m.name.split(" ")[0]}?</span>
                            <button onClick={() => remove(m.id, m.name)} className="rounded-lg bg-alert px-3 py-1 text-xs font-semibold text-alert-ink">
                              Yes, delete
                            </button>
                            <button onClick={() => setConfirmDelete(null)} className="rounded-lg px-2 py-1 text-xs font-semibold ring-1 ring-line hover:bg-paper">
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex gap-2">
                            <button
                              onClick={() => sendLink(m.id, m.name)}
                              title="Email them a link to set a new password"
                              className="rounded-lg px-3 py-1 text-xs font-semibold ring-1 ring-line hover:bg-paper"
                            >
                              Password link
                            </button>
                            <button
                              onClick={() => setConfirmDelete(m.id)}
                              title="Delete this member"
                              className="rounded-lg px-3 py-1 text-xs font-semibold text-alert-ink ring-1 ring-line hover:bg-alert"
                            >
                              Delete
                            </button>
                          </span>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <LoadMore {...loader} noun="members" />
          </div>
        )}
      </section>
      <p className="mt-3 text-xs text-muted">
        &quot;Project lead&quot; comes from leading a startup. Click a status to suspend someone (it logs them out and blocks login) or restore them. &quot;Password link&quot; emails them a link to set a new password. &quot;Delete&quot; removes the member for good.
      </p>
    </div>
  );
}
