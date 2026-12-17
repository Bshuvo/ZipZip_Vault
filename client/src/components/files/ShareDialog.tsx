import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import type { FileItem, LinkItem, ShareByMe } from "../../types";
import { Button, ErrorBox, Input, Modal } from "../ui";
import { formatDate } from "../../lib";

export function ShareDialog({ file, onClose }: { file: FileItem; onClose: () => void }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [hours, setHours] = useState(24);
  const [fresh, setFresh] = useState<{ url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const shares = useQuery({ queryKey: ["shares", file.id], queryFn: () => api.get<ShareByMe[]>(`/shares?direction=by-me&fileId=${file.id}`) });
  const links = useQuery({ queryKey: ["links", file.id], queryFn: () => api.get<LinkItem[]>(`/share-links?fileId=${file.id}`) });
  const inv = () => { qc.invalidateQueries({ queryKey: ["shares"] }); qc.invalidateQueries({ queryKey: ["links", file.id] }); };

  const add = useMutation({ mutationFn: () => api.post("/shares", { fileId: file.id, email }), onSuccess: () => { setEmail(""); inv(); } });
  const revoke = useMutation({ mutationFn: (id: string) => api.del(`/shares/${id}`), onSuccess: inv });
  const mkLink = useMutation({
    mutationFn: () => api.post<{ url: string }>("/share-links", { fileId: file.id, expiresInHours: hours }),
    onSuccess: (r) => { setFresh({ url: r.url }); setCopied(false); inv(); },
  });
  const revLink = useMutation({ mutationFn: (id: string) => api.del(`/share-links/${id}`), onSuccess: inv });

  return (
    <Modal title={`Share "${file.originalName}"`} onClose={onClose}>
      <section aria-label="Share with a user" className="space-y-2">
        <h3 className="text-sm font-semibold">With a registered user (viewer)</h3>
        <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="flex items-end gap-2">
          <div className="flex-1"><Input type="email" placeholder="user@example.com" aria-label="User email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <Button type="submit" disabled={add.isPending}>Share</Button>
        </form>
        {add.error && <ErrorBox error={add.error} />}
        <ul className="divide-y divide-slate-100 text-sm">
          {shares.data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-1.5">
              <span>{s.grantee.name} <span className="text-slate-500">({s.grantee.email})</span> · {s.role.toLowerCase()}</span>
              <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => revoke.mutate(s.id)}>Revoke</Button>
            </li>
          ))}
          {shares.data?.length === 0 && <li className="py-1.5 text-slate-500">Not shared with anyone yet.</li>}
        </ul>
      </section>

      <section aria-label="Temporary links" className="mt-5 space-y-2 border-t border-slate-200 pt-4">
        <h3 className="text-sm font-semibold">Temporary link</h3>
        <div className="flex items-end gap-2">
          <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Expires in</span>
            <select value={hours} onChange={(e) => setHours(Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value={1}>1 hour</option><option value={24}>24 hours</option><option value={168}>7 days</option><option value={720}>30 days</option>
            </select>
          </label>
          <Button onClick={() => mkLink.mutate()} disabled={mkLink.isPending}>Create link</Button>
        </div>
        {mkLink.error && <ErrorBox error={mkLink.error} />}
        {fresh && (
          <div className="rounded-lg bg-indigo-50 p-3 text-sm" data-testid="new-link">
            <p className="mb-1 text-xs text-slate-600">Copy it now — for security the full link is only shown once.</p>
            <div className="flex gap-2">
              <input readOnly value={fresh.url} aria-label="Share URL" className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs" onFocus={(e) => e.target.select()} />
              <Button size="sm" onClick={async () => { await navigator.clipboard?.writeText(fresh.url).catch(() => {}); setCopied(true); }}>{copied ? "Copied" : "Copy"}</Button>
            </div>
          </div>
        )}
        <ul className="divide-y divide-slate-100 text-sm">
          {links.data?.map((l) => (
            <li key={l.id} className="flex items-center justify-between py-1.5">
              <span className={l.active ? "" : "text-slate-400 line-through"}>
                {l.revokedAt ? "Revoked" : l.active ? "Active" : "Expired"} · expires {formatDate(l.expiresAt)}
              </span>
              {l.active && <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => revLink.mutate(l.id)}>Revoke</Button>}
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={onClose}>Done</Button></div>
    </Modal>
  );
}
