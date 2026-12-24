import { api } from "@/lib/api-client";
import type { UserStatus } from "@/types/enums";

export async function getAdminUsers() {
  return api.get<any[]>("/api/admin/users");
}

export async function comprehensiveDeleteUser(userId: string) {
  return api.delete<{ success: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}`);
}

export async function updateUserStatus(userId: string, status: UserStatus) {
  return api.patch<{ success: boolean }>(
    `/api/admin/users/${encodeURIComponent(userId)}/status`,
    { status }
  );
}
