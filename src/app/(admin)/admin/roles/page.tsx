"use client";

import { useState } from "react";
import { AdminOnly } from "@/components/admin/AdminShell";
import { ErrorBox, Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/hooks";
import type { PermRole } from "@/lib/types";

export default function Page() {
  return (
    <AdminOnly>
      <Roles />
    </AdminOnly>
  );
}

const COLUMNS: { role: PermRole | "admin"; label: string }[] = [
  { role: "admin", label: "Admin" },
  { role: "lead", label: "Project lead" },
  { role: "member", label: "Member" },
  { role: "observer", label: "Observer" },
];

function Roles() {
  const { data, error, reload, setData } = useResource(api.permissions);
  const [actionError, setActionError] = useState<string | null>(null);

  if (error) return <ErrorBox error={error} onRetry={() => void reload()} />;
  if (!data) return <Loading />;

  const toggle = (role: PermRole, permission: string, allowed: boolean) => {
    setActionError(null);
    api.setPermission(role, permission, allowed).then(
      (matrix) => setData({ ...data, matrix }),
      (e: Error) => setActionError(e.message),
    );
  };
  const groups = [...new Set(data.permissions.map((p) => p.group))];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Admin area" title="Roles & permissions" />
      <p className="-mt-3 mb-5 text-sm text-muted">
        Tick what each role may do. Changes apply at once. Admins can always do everything. &quot;Project lead&quot; applies inside the startups a person leads.
      </p>
      {actionError && <div className="mb-4"><ErrorBox error={actionError} /></div>}
      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Permission</th>
              {COLUMNS.map((c) => (
                <th key={c.role} className="th text-center">
                  {c.label}
                  <span className="block font-normal normal-case text-muted">{data.people[c.role]} people</span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g}>
              <tr>
                <td colSpan={5} className="bg-paper px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted">{g}</td>
              </tr>
              {data.permissions
                .filter((p) => p.group === g)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="td">{p.label}</td>
                    {COLUMNS.map((c) => (
                      <td key={c.role} className="td text-center">
                        {c.role === "admin" ? (
                          <input type="checkbox" checked disabled aria-label={`Admin: ${p.label}`} className="size-4 accent-ink" />
                        ) : (
                          <input
                            type="checkbox"
                            checked={data.matrix[c.role][p.id] ?? false}
                            onChange={(e) => toggle(c.role as PermRole, p.id, e.target.checked)}
                            aria-label={`${c.label}: ${p.label}`}
                            className="size-4 cursor-pointer accent-ink"
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      </section>
    </div>
  );
}
