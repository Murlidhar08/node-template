import { api } from "@/lib/api-client";

export interface SetupAdminPayload {
  name: string;
  email: string;
  password: string;
  username: string;
  setupToken: string;
}

export async function getSetupStatus() {
  return api.get<{ setupRequired: boolean }>("/api/setup/status");
}

export async function setupAdmin(payload: SetupAdminPayload) {
  return api.post<{ success: boolean }>("/api/setup", payload);
}

export async function confirmDeleteAccountWithToken(token: string) {
  return api.post<{ success: boolean }>("/api/auth/confirm-delete-account", { token });
}

export async function checkBackendPermission(resource: string, action: string) {
  return api.get<{ allowed: boolean }>(
    `/api/auth/check-permission?resource=${encodeURIComponent(resource)}&action=${encodeURIComponent(action)}`
  );
}
