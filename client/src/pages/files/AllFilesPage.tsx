import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";
import type { FileItem } from "../../types";
import { Empty, ErrorBox, PageTitle, Spinner } from "../../components/ui";
import { FileTable } from "../../components/files/FileTable";
import { UploadButton } from "../../components/files/UploadButton";

export function AllFilesPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (type) params.set("type", type);
  const { data, isPending, error } = useQuery({
    queryKey: ["files", search, type],
    queryFn: () => api.get<FileItem[]>(`/files?${params}`),
  });
  return (
    <>
      <PageTitle actions={<UploadButton />}>All Files</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name…" aria-label="Search files" className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All types</option><option value="pdf">PDF</option><option value="image">Images</option><option value="text">Text</option><option value="office">Office documents</option>
        </select>
      </div>
      {error ? <ErrorBox error={error} /> : isPending ? <Spinner /> : data.length ? <FileTable files={data} /> : <Empty>{search || type ? "No files match your filters." : "No files yet. Upload a document to begin."}</Empty>}
    </>
  );
}
