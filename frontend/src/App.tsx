import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ImpersonationIndicator } from "@/components/auth/impersonation-indicator";
import { LoadingScreen } from "@/components/loading-screen";
import { AppProviders } from "@/components/providers";
import { PwaPinchZoomPreventer } from "@/components/pwa-pinch-zoom-preventer";
import { Toaster } from "@/components/ui/sonner";

const HomePage = lazy(() =>
  import("@/pages/HomePage").then((m) => ({ default: m.HomePage }))
);
const WelcomePage = lazy(() =>
  import("@/pages/WelcomePage").then((m) => ({ default: m.WelcomePage }))
);
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

const AuthLayout = lazy(() =>
  import("@/pages/auth/AuthLayout").then((m) => ({ default: m.AuthLayout }))
);
const LoginPage = lazy(() =>
  import("@/pages/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import("@/pages/auth/SignupPage").then((m) => ({ default: m.SignupPage }))
);
const SetupPage = lazy(() =>
  import("@/pages/auth/SetupPage").then((m) => ({ default: m.SetupPage }))
);
const TwoFactorPage = lazy(() =>
  import("@/pages/auth/TwoFactorPage").then((m) => ({ default: m.TwoFactorPage }))
);
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));
const ConfirmDeleteAccountPage = lazy(() => import("@/pages/auth/ConfirmDeleteAccountPage"));
const AuthErrorPage = lazy(() => import("@/pages/auth/AuthErrorPage"));

const BannedPage = lazy(() => import("@/pages/error/BannedPage"));
const ExpiredPage = lazy(() => import("@/pages/error/ExpiredPage"));
const PendingApprovalPage = lazy(() => import("@/pages/error/PendingApprovalPage"));
const ServerErrorPage = lazy(() => import("@/pages/error/ServerErrorPage"));
const SuspendedPage = lazy(() => import("@/pages/error/SuspendedPage"));
const UnauthorizedPage = lazy(() => import("@/pages/error/UnauthorizedPage"));

const PrivacyPage = lazy(() => import("@/pages/policy/PrivacyPage"));
const TermsPage = lazy(() => import("@/pages/policy/TermsPage"));

const AppLayout = lazy(() =>
  import("@/pages/app/AppLayout").then((m) => ({ default: m.AppLayout }))
);
const DashboardPage = lazy(() =>
  import("@/pages/app/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const SettingsPage = lazy(() => import("@/pages/app/settings/SettingsPage"));
const ProfilePage = lazy(() => import("@/pages/app/settings/ProfilePage"));
const EditProfilePage = lazy(() => import("@/pages/app/settings/EditProfilePage"));
const SecurityPage = lazy(() => import("@/pages/app/settings/SecurityPage"));
const LinkAccountPage = lazy(() => import("@/pages/app/settings/LinkAccountPage"));
const SessionManagementPage = lazy(() => import("@/pages/app/settings/SessionManagementPage"));
const DangerPage = lazy(() => import("@/pages/app/settings/DangerPage"));

const AdminLayout = lazy(() =>
  import("@/pages/app/admin/AdminLayout").then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() => import("@/pages/app/admin/AdminDashboardPage"));
const AdminSettingsPage = lazy(() => import("@/pages/app/admin/AdminSettingsPage"));
const AdminStoragePage = lazy(() => import("@/pages/app/admin/AdminStoragePage"));
const AdminUsersPage = lazy(() => import("@/pages/app/admin/AdminUsersPage"));
const AdminUserAddPage = lazy(() => import("@/pages/app/admin/AdminUserAddPage"));
const AdminUserDetailPage = lazy(() =>
  import("@/pages/app/admin/AdminUserDetailPage").then((m) => ({
    default: m.AdminUserDetailPage,
  }))
);
const AdminUserEditPage = lazy(() =>
  import("@/pages/app/admin/AdminUserEditPage").then((m) => ({
    default: m.AdminUserEditPage,
  }))
);

export function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Suspense fallback={<LoadingScreen />}>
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
        </Suspense>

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
