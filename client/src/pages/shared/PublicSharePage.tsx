import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api } from "../../services/api";
import { Card } from "../../components/ui";
import { formatBytes, formatDate, kind } from "../../lib";

export function PublicSharePage() {
  const { token } = useParams();
  const { data, isPending, isError } = useQuery({
    queryKey: ["public-link", token], retry: false,
    queryFn: () => api.get<{ file: { name: string; size: number; mimeType: string }; expiresAt: string }>(`/share-links/${token}`),
  });
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 text-center">
        <div className="text-4xl">🔒</div>
        <h1 className="mt-2 text-xl font-semibold">Secure Document Vault</h1>
        {isPending ? <p className="mt-4 text-sm text-slate-500">Checking link…</p> : isError ? (
          <p role="alert" className="mt-4 text-sm text-red-600">This link is invalid, expired or has been revoked.</p>
        ) : (
          <>
            <p className="mt-4 break-words font-medium" data-testid="public-file-name">{data.file.name}</p>
            <p className="text-sm text-slate-500">{kind(data.file.mimeType)} · {formatBytes(data.file.size)}</p>
            <a href={`/api/share-links/${token}/download`} className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Download</a>
            <p className="mt-3 text-xs text-slate-500">Link expires {formatDate(data.expiresAt)}</p>
          </>
        )}
      </Card>
    </div>
  );
}
