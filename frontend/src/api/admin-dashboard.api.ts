import { api } from "@/lib/api-client";
import type {
  AdminDashboardSummary,
  SystemUpdateStatus,
  TriggerUpdateResult,
} from "@/types/admin-dashboard";

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  return api.get<AdminDashboardSummary>("/api/admin/dashboard");
}

export async function adminRevokeSession(sessionId: string) {
  return api.delete<{ success: boolean }>(
    `/api/admin/sessions/${encodeURIComponent(sessionId)}`
  );
}

export async function checkSystemUpdate(): Promise<SystemUpdateStatus> {
  return api.get<SystemUpdateStatus>("/api/admin/system-update");
}

export async function triggerSystemUpdate(): Promise<TriggerUpdateResult> {
  return api.post<TriggerUpdateResult>("/api/admin/system-update");
}
