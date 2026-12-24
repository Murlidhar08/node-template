import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ImpersonationIndicator } from "@/components/auth/impersonation-indicator";
import { AppProviders } from "@/components/providers";
import { PwaPinchZoomPreventer } from "@/components/pwa-pinch-zoom-preventer";
import { Toaster } from "@/components/ui/sonner";

import { HomePage } from "@/pages/HomePage";
import { WelcomePage } from "@/pages/WelcomePage";
import NotFoundPage from "@/pages/NotFoundPage";

import { AuthLayout } from "@/pages/auth/AuthLayout";
import { LoginPage } from "@/pages/auth/LoginPage";
import { SignupPage } from "@/pages/auth/SignupPage";
import { SetupPage } from "@/pages/auth/SetupPage";
import { TwoFactorPage } from "@/pages/auth/TwoFactorPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage";
import ConfirmDeleteAccountPage from "@/pages/auth/ConfirmDeleteAccountPage";
import AuthErrorPage from "@/pages/auth/AuthErrorPage";

import BannedPage from "@/pages/error/BannedPage";
import ExpiredPage from "@/pages/error/ExpiredPage";
import PendingApprovalPage from "@/pages/error/PendingApprovalPage";
import ServerErrorPage from "@/pages/error/ServerErrorPage";
import SuspendedPage from "@/pages/error/SuspendedPage";
import UnauthorizedPage from "@/pages/error/UnauthorizedPage";

import PrivacyPage from "@/pages/policy/PrivacyPage";
import TermsPage from "@/pages/policy/TermsPage";

import { AppLayout } from "@/pages/app/AppLayout";
import { DashboardPage } from "@/pages/app/DashboardPage";
import SettingsPage from "@/pages/app/settings/SettingsPage";
import ProfilePage from "@/pages/app/settings/ProfilePage";
import EditProfilePage from "@/pages/app/settings/EditProfilePage";
import SecurityPage from "@/pages/app/settings/SecurityPage";
import LinkAccountPage from "@/pages/app/settings/LinkAccountPage";
import SessionManagementPage from "@/pages/app/settings/SessionManagementPage";
import DangerPage from "@/pages/app/settings/DangerPage";

import { AdminLayout } from "@/pages/app/admin/AdminLayout";
import AdminDashboardPage from "@/pages/app/admin/AdminDashboardPage";
import AdminSettingsPage from "@/pages/app/admin/AdminSettingsPage";
import AdminStoragePage from "@/pages/app/admin/AdminStoragePage";
import AdminUsersPage from "@/pages/app/admin/AdminUsersPage";
import AdminUserAddPage from "@/pages/app/admin/AdminUserAddPage";
import { AdminUserDetailPage } from "@/pages/app/admin/AdminUserDetailPage";
import { AdminUserEditPage } from "@/pages/app/admin/AdminUserEditPage";

export function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/welcome" element={<WelcomePage />} />

          {/* Authentication Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route path="/two-factor" element={<TwoFactorPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/confirm-delete-account" element={<ConfirmDeleteAccountPage />} />
            <Route path="/error" element={<AuthErrorPage />} />
          </Route>

          {/* Status & Error Routes */}
          <Route path="/banned" element={<BannedPage />} />
          <Route path="/expired" element={<ExpiredPage />} />
          <Route path="/pending-approval" element={<PendingApprovalPage />} />
          <Route path="/server-error" element={<ServerErrorPage />} />
          <Route path="/suspended" element={<SuspendedPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Legal / Policy Routes */}
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/terms-and-services" element={<Navigate to="/terms" replace />} />
          <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />

          {/* Protected Application Routes */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Settings */}
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/profile" element={<ProfilePage />} />
            <Route path="/settings/profile/edit" element={<EditProfilePage />} />
            <Route path="/settings/security" element={<SecurityPage />} />
            <Route path="/settings/link-account" element={<LinkAccountPage />} />
            <Route path="/settings/session-management" element={<SessionManagementPage />} />
            <Route path="/settings/danger" element={<DangerPage />} />

            {/* Admin */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="storage" element={<AdminStoragePage />} />
              <Route path="user" element={<AdminUsersPage />} />
              <Route path="user/add" element={<AdminUserAddPage />} />
              <Route path="user/:userId" element={<AdminUserDetailPage />} />
              <Route path="user/:userId/edit" element={<AdminUserEditPage />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>

        <Toaster
          position="top-center"
          expand={false}
          richColors
          closeButton
          swipeDirections={["left", "right"]}
        />
        <ImpersonationIndicator />
        <PwaPinchZoomPreventer />
      </AppProviders>
    </BrowserRouter>
  );
}
export default App;
