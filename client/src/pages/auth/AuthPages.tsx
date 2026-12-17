import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authClient } from "../../services/api";
import { Button, Card, Input } from "../../components/ui";

function Frame({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="text-3xl">🔒</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-slate-500">Secure Document Vault</p>
        </div>
        <Card className="p-5">{children}</Card>
        <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const nav = useNavigate();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await authClient.signIn.email({ email: String(f.get("email")), password: String(f.get("password")) });
    setBusy(false);
    if (error) setErr(error.message ?? "Invalid email or password"); else nav("/");
  }
  return (
    <Frame title="Sign in" footer={<>No account? <Link className="font-medium text-indigo-700 hover:underline" to="/register">Create one</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Input name="email" type="email" label="Email" required autoComplete="email" />
        <Input name="password" type="password" label="Password" required autoComplete="current-password" />
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </Frame>
  );
}

export function RegisterPage() {
  const nav = useNavigate();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) return setErr("Password must be at least 8 characters");
    if (password !== String(f.get("confirm"))) return setErr("Passwords do not match");
    setBusy(true);
    const { error } = await authClient.signUp.email({ name: String(f.get("name")), email: String(f.get("email")), password });
    setBusy(false);
    if (error) setErr(error.message ?? "Could not create account"); else nav("/");
  }
  return (
    <Frame title="Create account" footer={<>Already registered? <Link className="font-medium text-indigo-700 hover:underline" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Input name="name" label="Name" required maxLength={100} autoComplete="name" />
        <Input name="email" type="email" label="Email" required autoComplete="email" />
        <Input name="password" type="password" label="Password (min 8 characters)" required minLength={8} autoComplete="new-password" />
        <Input name="confirm" type="password" label="Confirm password" required autoComplete="new-password" />
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
      </form>
    </Frame>
  );
}
