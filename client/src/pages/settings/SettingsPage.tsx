import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, authClient } from "../../services/api";
import type { AuditItem } from "../../types";
import { useMe } from "../../hooks/useMe";
import { Button, Card, ErrorBox, Input, PageTitle } from "../../components/ui";
import { formatDate } from "../../lib";

export function SettingsPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [name, setName] = useState<string | null>(null);
  const save = useMutation({ mutationFn: (n: string) => api.patch("/users/me", { name: n }), onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }) });
  const logs = useQuery({ queryKey: ["audit"], queryFn: () => api.get<AuditItem[]>("/audit-logs") });
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: async () => (await authClient.listSessions()).data ?? [] });
  const revokeOthers = useMutation({ mutationFn: () => authClient.revokeOtherSessions(), onSuccess: () => sessions.refetch() });

  return (
    <>
      <PageTitle>Settings</PageTitle>
      <div className="space-y-6">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Profile</h2>
          <form className="flex max-w-md items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (name?.trim()) save.mutate(name.trim()); }}>
            <div className="flex-1"><Input label="Display name" value={name ?? me?.name ?? ""} onChange={(e) => setName(e.target.value)} maxLength={100} required /></div>
            <Button type="submit" disabled={save.isPending}>Save</Button>
          </form>
          <p className="mt-2 text-sm text-slate-500">{me?.email} · role: {me?.role}</p>
          {save.isSuccess && <p className="mt-1 text-sm text-green-700">Saved.</p>}
          {save.error && <ErrorBox error={save.error} />}
        </Card>

        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Active sessions</h2>
            <Button size="sm" variant="secondary" onClick={() => revokeOthers.mutate()} disabled={revokeOthers.isPending}>Sign out other devices</Button></div>
          <ul className="divide-y divide-slate-100 text-sm">
            {sessions.data?.map((s) => <li key={s.id} className="py-1.5"><span className="font-medium">{(s.userAgent ?? "Unknown device").slice(0, 70)}</span><span className="ml-2 text-slate-500">expires {formatDate(String(s.expiresAt))}</span></li>)}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="mb-2 font-semibold">Audit log {me?.role === "admin" && <span className="text-xs font-normal text-slate-500">(all users)</span>}</h2>
          {logs.error ? <ErrorBox error={logs.error} /> : (
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2 pr-3">When</th><th className="pr-3">Action</th><th>Details</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.data?.map((l) => (
                    <tr key={l.id}><td className="whitespace-nowrap py-1.5 pr-3 text-slate-500">{formatDate(l.createdAt)}</td><td className="pr-3 font-mono text-xs">{l.action}</td>
                      <td className="text-slate-600">{me?.role === "admin" && l.actor ? `${l.actor} · ` : ""}{l.metadata && typeof l.metadata.name === "string" ? l.metadata.name : ""}</td></tr>
                  ))}
                </tbody>
              </table>
              {logs.data?.length === 0 && <p className="py-3 text-sm text-slate-500">No activity yet.</p>}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
