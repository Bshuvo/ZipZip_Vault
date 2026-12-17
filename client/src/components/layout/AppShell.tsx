import { useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "../../services/api";
import { useMe } from "../../hooks/useMe";
import { formatBytes } from "../../lib";

const nav = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/files", label: "All Files" },
  { to: "/folders", label: "Folders" },
  { to: "/shared-with-me", label: "Shared With Me" },
  { to: "/shared-by-me", label: "Shared By Me" },
  { to: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function logout() {
    await authClient.signOut();
    qc.clear();
    navigate("/login");
  }

  return (
    <div className="min-h-screen md:flex">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <span className="font-semibold text-indigo-700">🔒 ZipZip Vault</span>
        <button
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="rounded border border-slate-300 px-2.5 py-1 text-sm"
        >
          Menu
        </button>
      </header>
      <aside
        className={`${open ? "block" : "hidden"} w-full shrink-0 border-r border-slate-200 bg-white p-4 md:sticky md:top-0 md:block md:h-screen md:w-60`}
      >
        <div className="mb-6 hidden items-center gap-2 text-lg font-semibold text-indigo-700 md:flex">
          🔒 ZipZip Vault
        </div>
        <nav aria-label="Main" className="space-y-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <div className="truncate font-medium text-slate-800">{me?.name}</div>
          <div className="truncate">{me?.email}</div>
          {me && (
            <div className="mt-1">
              {formatBytes(me.usage.bytes)} used · {me.usage.files} files
            </div>
          )}
          <button
            onClick={logout}
            className="mt-2 font-medium text-indigo-700 hover:underline"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
