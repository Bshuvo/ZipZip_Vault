import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { authClient } from "../services/api";
import { Spinner } from "../components/ui";
import { AppShell } from "../components/layout/AppShell";
import { LoginPage, RegisterPage } from "../pages/auth/AuthPages";
import { DashboardPage } from "../pages/dashboard/DashboardPage";
import { AllFilesPage } from "../pages/files/AllFilesPage";
import { FoldersPage } from "../pages/folders/FoldersPage";
import { SharedWithMePage, SharedByMePage } from "../pages/shared/SharedPages";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { PublicSharePage } from "../pages/shared/PublicSharePage";

function Protected() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <Spinner />;
  if (!data) return <Navigate to="/login" replace />;
  return <AppShell><Outlet /></AppShell>;
}

function GuestOnly() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <Spinner />;
  return data ? <Navigate to="/" replace /> : <Outlet />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/s/:token" element={<PublicSharePage />} />
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<Protected />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/files" element={<AllFilesPage />} />
        <Route path="/folders" element={<FoldersPage />} />
        <Route path="/folders/:id" element={<FoldersPage />} />
        <Route path="/shared-with-me" element={<SharedWithMePage />} />
        <Route path="/shared-by-me" element={<SharedByMePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
