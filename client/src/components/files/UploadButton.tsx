import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import { Button } from "../ui";

export function UploadButton({ folderId }: { folderId?: string | null }) {
  const ref = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!list.length) return;
    setBusy(true); setErr("");
    for (const f of list) {
      try { await api.upload(f, folderId); } catch (ex) { setErr(`${f.name}: ${ex instanceof Error ? ex.message : "failed"}`); }
    }
    setBusy(false);
    qc.invalidateQueries();
  }
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <input ref={ref} type="file" multiple className="hidden" aria-label="Upload files" data-testid="upload-input" onChange={onChange} />
      <Button onClick={() => ref.current?.click()} disabled={busy}>{busy ? "Uploading…" : "⬆ Upload"}</Button>
      {err && <span role="alert" className="max-w-xs text-xs text-red-600">{err}</span>}
    </span>
  );
}
