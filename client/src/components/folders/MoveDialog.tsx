import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";
import type { FolderItem } from "../../types";
import { Button, ErrorBox, Modal } from "../ui";

export function MoveDialog({ title, onClose, onPick, excludeId }: { title: string; onClose: () => void; onPick: (folderId: string | null) => Promise<void>; excludeId?: string }) {
  const { data = [] } = useQuery({ queryKey: ["folders-all"], queryFn: () => api.get<FolderItem[]>("/folders?all=true") });
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const byParent = (p: string | null) => data.filter((f) => f.parentId === p && f.id !== excludeId);
  async function pick(id: string | null) {
    setBusy(true); setErr(null);
    try { await onPick(id); } catch (e) { setErr(e); setBusy(false); }
  }
  const render = (parent: string | null, depth: number): React.ReactNode =>
    byParent(parent).map((f) => (
      <div key={f.id}>
        <button disabled={busy} onClick={() => pick(f.id)} style={{ paddingLeft: 12 + depth * 18 }}
          className="block w-full rounded px-3 py-1.5 text-left text-sm hover:bg-indigo-50">📁 {f.name}</button>
        {render(f.id, depth + 1)}
      </div>
    ));
  return (
    <Modal title={title} onClose={onClose}>
      <div className="max-h-72 overflow-auto rounded-lg border border-slate-200 p-1">
        <button disabled={busy} onClick={() => pick(null)} className="block w-full rounded px-3 py-1.5 text-left text-sm hover:bg-indigo-50">🏠 Top level (no folder)</button>
        {render(null, 0)}
      </div>
      {err != null && <div className="mt-3"><ErrorBox error={err} /></div>}
      <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={onClose}>Cancel</Button></div>
    </Modal>
  );
}
