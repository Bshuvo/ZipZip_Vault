import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({ baseURL: window.location.origin });

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  return body as T;
}

const json = (method: string, data?: unknown): RequestInit => ({
  method, credentials: "include",
  headers: data !== undefined ? { "Content-Type": "application/json" } : undefined,
  body: data !== undefined ? JSON.stringify(data) : undefined,
});

export const api = {
  get: <T,>(url: string) => fetch(`/api${url}`, { credentials: "include" }).then((r) => handle<T>(r)),
  post: <T,>(url: string, data?: unknown) => fetch(`/api${url}`, json("POST", data ?? {})).then((r) => handle<T>(r)),
  patch: <T,>(url: string, data: unknown) => fetch(`/api${url}`, json("PATCH", data)).then((r) => handle<T>(r)),
  del: (url: string) => fetch(`/api${url}`, json("DELETE")).then((r) => handle<void>(r)),
  upload: <T,>(file: File, folderId?: string | null) => {
    const fd = new FormData();
    if (folderId) fd.append("folderId", folderId);
    fd.append("file", file);
    return fetch("/api/files", { method: "POST", credentials: "include", body: fd }).then((r) => handle<T>(r));
  },
};

/** Authenticated download: the browser navigates to the API, cookies authorise it. */
export const downloadUrl = (id: string) => `/api/files/${id}/download`;
