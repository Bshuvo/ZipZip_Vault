import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import type { FileItem, FolderItem } from "../../types";
import { Card, Empty, ErrorBox, PageTitle, Spinner } from "../../components/ui";
import { UploadButton } from "../../components/files/UploadButton";
import { FileTable } from "../../components/files/FileTable";
import { formatBytes } from "../../lib";

interface Dash {
  usage: { bytes: number; files: number };
  recent: FileItem[];
  folders: FolderItem[];
  shared: { id: string; file: { id: string; originalName: string; size: number }; owner: { name: string; email: string } }[];
}

export function DashboardPage() {
  const { data, isPending, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dash>("/dashboard") });
  if (isPending) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <>
      <PageTitle actions={<UploadButton />}>Dashboard</PageTitle>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4"><div className="text-xs uppercase tracking-wide text-slate-500">Storage used</div><div className="mt-1 text-2xl font-semibold">{formatBytes(data.usage.bytes)}</div></Card>
        <Card className="p-4"><div className="text-xs uppercase tracking-wide text-slate-500">Documents</div><div className="mt-1 text-2xl font-semibold">{data.usage.files}</div></Card>
        <Card className="p-4"><div className="text-xs uppercase tracking-wide text-slate-500">Shared with you</div><div className="mt-1 text-2xl font-semibold">{data.shared.length}{data.shared.length === 5 ? "+" : ""}</div></Card>
      </div>

      <h2 className="mb-2 text-lg font-semibold">Recent files</h2>
      {data.recent.length ? <FileTable files={data.recent} /> : <Empty>No files yet. Upload your first document to get started.</Empty>}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-2 text-lg font-semibold">Recent folders</h2>
          {data.folders.length ? (
            <Card className="divide-y divide-slate-100">
              {data.folders.map((f) => <Link key={f.id} to={`/folders/${f.id}`} className="block px-4 py-2.5 text-sm hover:bg-slate-50">📁 {f.name}</Link>)}
            </Card>
          ) : <Empty>No folders yet.</Empty>}
        </section>
        <section>
          <h2 className="mb-2 text-lg font-semibold">Shared with me</h2>
          {data.shared.length ? (
            <Card className="divide-y divide-slate-100">
              {data.shared.map((s) => <div key={s.id} className="px-4 py-2.5 text-sm"><div className="font-medium">{s.file.originalName}</div><div className="text-xs text-slate-500">from {s.owner.name} · {formatBytes(s.file.size)}</div></div>)}
            </Card>
          ) : <Empty>Nothing has been shared with you.</Empty>}
        </section>
      </div>
    </>
  );
}
