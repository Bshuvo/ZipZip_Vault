import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import type { FileItem, FolderItem } from "../../types";
import { Button, Empty, ErrorBox, Input, Modal, PageTitle, Spinner } from "../../components/ui";
import { FileTable } from "../../components/files/FileTable";
import { UploadButton } from "../../components/files/UploadButton";
import { MoveDialog } from "../../components/folders/MoveDialog";

interface Detail { folder: FolderItem; breadcrumbs: { id: string; name: string }[]; children: FolderItem[]; files: FileItem[] }

export function FoldersPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<FolderItem | null>(null);
  const [moving, setMoving] = useState<FolderItem | null>(null);

  const detail = useQuery({ queryKey: ["folder", id], enabled: !!id, queryFn: () => api.get<Detail>(`/folders/${id}`) });
  const root = useQuery({
    queryKey: ["folder-root"], enabled: !id,
    queryFn: async () => ({
      children: await api.get<FolderItem[]>("/folders"),
      files: await api.get<FileItem[]>("/files?folderId=root"),
    }),
  });
  const refresh = () => qc.invalidateQueries();
  const del = useMutation({ mutationFn: (fid: string) => api.del(`/folders/${fid}`), onSuccess: refresh });

  const src = id ? detail : root;
  const children = (id ? detail.data?.children : root.data?.children) ?? [];
  const files = (id ? detail.data?.files : root.data?.files) ?? [];
  const crumbs = detail.data?.breadcrumbs ?? [];

  return (
    <>
      <PageTitle actions={<><Button variant="secondary" onClick={() => setCreating(true)}>＋ New folder</Button><UploadButton folderId={id} /></>}>Folders</PageTitle>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-slate-600">
        <Link to="/folders" className="hover:underline">Top level</Link>
        {id && crumbs.map((c) => <span key={c.id} className="flex items-center gap-1">/ <Link to={`/folders/${c.id}`} className="hover:underline">{c.name}</Link></span>)}
      </nav>
      {src.error ? <ErrorBox error={src.error} /> : src.isPending ? <Spinner /> : (
        <>
          {del.error && <div className="mb-3"><ErrorBox error={del.error} /></div>}
          {children.length > 0 && (
            <ul className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((f) => (
                <li key={f.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  <Link to={`/folders/${f.id}`} className="block truncate font-medium hover:text-indigo-700">📁 {f.name}</Link>
                  <div className="mt-0.5 text-xs text-slate-500">{f._count?.files ?? 0} files · {f._count?.children ?? 0} folders</div>
                  <div className="mt-2 flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setRenaming(f)}>Rename</Button>
                    <Button size="sm" variant="ghost" onClick={() => setMoving(f)}>Move</Button>
                    <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => confirm(`Delete folder "${f.name}"?`) && del.mutate(f.id)}>Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {files.length ? <FileTable files={files} /> : children.length ? null : <Empty>This folder is empty.</Empty>}
        </>
      )}
      {creating && <NameDialog title="New folder" initial="" onClose={() => setCreating(false)} onSubmit={async (name) => { await api.post("/folders", { name, parentId: id ?? null }); refresh(); }} />}
      {renaming && <NameDialog title="Rename folder" initial={renaming.name} onClose={() => setRenaming(null)} onSubmit={async (name) => { await api.patch(`/folders/${renaming.id}`, { name }); refresh(); }} />}
      {moving && <MoveDialog title={`Move "${moving.name}"`} excludeId={moving.id} onClose={() => setMoving(null)} onPick={async (p) => { await api.patch(`/folders/${moving.id}`, { parentId: p }); refresh(); setMoving(null); }} />}
    </>
  );
}

function NameDialog({ title, initial, onClose, onSubmit }: { title: string; initial: string; onClose: () => void; onSubmit: (name: string) => Promise<void> }) {
  const [name, setName] = useState(initial);
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); try { await onSubmit(name); onClose(); } catch (x) { setErr(x); setBusy(false); } }} className="space-y-3">
        <Input label="Folder name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={255} autoFocus />
        {err != null && <ErrorBox error={err} />}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>Save</Button></div>
      </form>
    </Modal>
  );
}
