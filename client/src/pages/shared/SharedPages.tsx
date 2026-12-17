import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, downloadUrl } from "../../services/api";
import type { ShareByMe, ShareWithMe } from "../../types";
import { Button, Empty, ErrorBox, PageTitle, Spinner } from "../../components/ui";
import { formatBytes, formatDate, kind } from "../../lib";

export function SharedWithMePage() {
  const { data, isPending, error } = useQuery({ queryKey: ["shares", "with-me"], queryFn: () => api.get<ShareWithMe[]>("/shares?direction=with-me") });
  return (
    <>
      <PageTitle>Shared With Me</PageTitle>
      {error ? <ErrorBox error={error} /> : isPending ? <Spinner /> : !data.length ? <Empty>No one has shared a document with you yet.</Empty> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2.5">Name</th><th className="px-4 py-2.5">Shared by</th><th className="px-4 py-2.5">Size</th><th className="px-4 py-2.5">Access</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-medium">{s.file.originalName} <span className="text-xs font-normal text-slate-500">{kind(s.file.mimeType)}</span></td>
                  <td className="px-4 py-2.5 text-slate-600">{s.owner.name}<div className="text-xs">{s.owner.email}</div></td>
                  <td className="px-4 py-2.5 text-slate-600">{formatBytes(s.file.size)}</td>
                  <td className="px-4 py-2.5 text-slate-600">{s.role.toLowerCase()}</td>
                  <td className="px-4 py-2.5 text-right"><a className="rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50" href={downloadUrl(s.file.id)}>Download</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function SharedByMePage() {
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ["shares", "by-me"], queryFn: () => api.get<ShareByMe[]>("/shares?direction=by-me") });
  const revoke = useMutation({ mutationFn: (id: string) => api.del(`/shares/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["shares"] }) });
  return (
    <>
      <PageTitle>Shared By Me</PageTitle>
      <p className="mb-4 text-sm text-slate-600">Manage who can access your documents. To create temporary links, use <strong>Share</strong> on a file in All Files or Folders.</p>
      {revoke.error && <ErrorBox error={revoke.error} />}
      {error ? <ErrorBox error={error} /> : isPending ? <Spinner /> : !data.length ? <Empty>You haven't shared any documents with other users.</Empty> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2.5">Document</th><th className="px-4 py-2.5">Shared with</th><th className="px-4 py-2.5">Role</th><th className="px-4 py-2.5">Since</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-medium">{s.file.originalName}</td>
                  <td className="px-4 py-2.5 text-slate-600">{s.grantee.name}<div className="text-xs">{s.grantee.email}</div></td>
                  <td className="px-4 py-2.5 text-slate-600">{s.role.toLowerCase()}</td>
                  <td className="px-4 py-2.5 text-slate-600">{formatDate(s.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right"><Button size="sm" variant="ghost" className="!text-red-600" onClick={() => confirm(`Revoke ${s.grantee.email}'s access?`) && revoke.mutate(s.id)}>Revoke</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
