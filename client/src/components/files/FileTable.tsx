import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, downloadUrl } from "../../services/api";
import type { FileItem } from "../../types";
import { Button, ErrorBox, Input, Modal } from "../ui";
import { formatBytes, formatDate, kind } from "../../lib";
import { ShareDialog } from "./ShareDialog";
import { MoveDialog } from "../folders/MoveDialog";

export function FileTable({ files, readOnly = false }: { files: FileItem[]; readOnly?: boolean }) {
  const qc = useQueryClient();
  const [renaming, setRenaming] = useState<FileItem | null>(null);
  const [sharing, setSharing] = useState<FileItem | null>(null);
  const [moving, setMoving] = useState<FileItem | null>(null);
  const refresh = () => { qc.invalidateQueries(); };
  const del = useMutation({ mutationFn: (id: string) => api.del(`/files/${id}`), onSuccess: refresh });

  return (
    <>
      {del.error && <ErrorBox error={del.error} />}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-2.5">Name</th><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Size</th><th className="px-4 py-2.5">Uploaded</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {files.map((f) => (
              <tr key={f.id} className="hover:bg-slate-50">
                <td className="max-w-xs truncate px-4 py-2.5 font-medium" title={f.originalName}>{f.originalName}</td>
                <td className="px-4 py-2.5 text-slate-600">{kind(f.mimeType)}</td>
                <td className="px-4 py-2.5 text-slate-600">{formatBytes(f.size)}</td>
                <td className="px-4 py-2.5 text-slate-600">{formatDate(f.createdAt)}</td>
                <td className="px-4 py-2.5">
                  <div className="flex justify-end gap-1">
                    <a href={downloadUrl(f.id)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100">Download</a>
                    {!readOnly && <>
                      <Button size="sm" variant="ghost" onClick={() => setRenaming(f)}>Rename</Button>
                      <Button size="sm" variant="ghost" onClick={() => setMoving(f)}>Move</Button>
                      <Button size="sm" variant="ghost" onClick={() => setSharing(f)}>Share</Button>
                      <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => confirm(`Delete "${f.originalName}"? This cannot be undone.`) && del.mutate(f.id)}>Delete</Button>
                    </>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {renaming && <RenameDialog file={renaming} onClose={() => setRenaming(null)} onDone={refresh} />}
      {sharing && <ShareDialog file={sharing} onClose={() => setSharing(null)} />}
      {moving && <MoveDialog title={`Move "${moving.originalName}"`} onClose={() => setMoving(null)}
        onPick={async (folderId) => { await api.patch(`/files/${moving.id}`, { folderId }); refresh(); setMoving(null); }} />}
    </>
  );
}

function RenameDialog({ file, onClose, onDone }: { file: FileItem; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(file.originalName);
  const m = useMutation({ mutationFn: () => api.patch(`/files/${file.id}`, { name }), onSuccess: () => { onDone(); onClose(); } });
  return (
    <Modal title="Rename file" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-3">
        <Input label="File name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={255} autoFocus />
        {m.error && <ErrorBox error={m.error} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={m.isPending}>Save</Button></div>
      </form>
    </Modal>
  );
}
