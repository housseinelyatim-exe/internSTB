import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth, homePathForRole } from "@/contexts/AuthContext";
import { Role } from "@/api/types";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";

import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";

import { ProfilePage } from "@/pages/intern/ProfilePage";
import { BrowseInternshipsPage } from "@/pages/intern/BrowseInternshipsPage";
import { InternshipDetailPage } from "@/pages/intern/InternshipDetailPage";
import { RecommendationsPage } from "@/pages/intern/RecommendationsPage";
import { MyApplicationsPage } from "@/pages/intern/MyApplicationsPage";

import { MyProjectsPage } from "@/pages/department/MyProjectsPage";
import { ProjectFormPage } from "@/pages/department/ProjectFormPage";
import { ReviewApplicationsPage } from "@/pages/department/ReviewApplicationsPage";

import { ManageAccountsPage } from "@/pages/admin/ManageAccountsPage";
import { OversightDashboardPage } from "@/pages/admin/OversightDashboardPage";

function RoleHomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homePathForRole(user.role)} replace />;
}

function App() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Authenticated app shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<RoleHomeRedirect />} />

          {/* Intern */}
          <Route element={<ProtectedRoute allowedRoles={[Role.Intern]} />}>
            <Route path="/internships" element={<BrowseInternshipsPage />} />
            <Route path="/internships/:id" element={<InternshipDetailPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />
            <Route path="/applications/mine" element={<MyApplicationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Department */}
          <Route element={<ProtectedRoute allowedRoles={[Role.Department]} />}>
            <Route path="/department/projects" element={<MyProjectsPage />} />
            <Route path="/department/projects/new" element={<ProjectFormPage />} />
            <Route path="/department/projects/:id/edit" element={<ProjectFormPage />} />
            <Route path="/department/applications" element={<ReviewApplicationsPage />} />
          </Route>

          {/* Admin */}
          <Route element={<ProtectedRoute allowedRoles={[Role.Admin]} />}>
            <Route path="/admin/oversight" element={<OversightDashboardPage />} />
            <Route path="/admin/accounts" element={<ManageAccountsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
