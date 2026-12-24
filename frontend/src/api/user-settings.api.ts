import { api } from "@/lib/api-client";
import type { UserSettingsInput } from "@/types/user";

export async function getUserSettings() {
  return api.get<any>("/api/settings");
}

export async function upsertUserSettings(data: UserSettingsInput) {
  return api.put<any>("/api/settings", data);
}

export async function getListUserAccounts() {
  return api.get<any[]>("/api/settings/accounts");
}

export async function getListSessions() {
  return api.get<any[]>("/api/settings/sessions");
}

export async function getAppVersion(): Promise<string> {
  const res = await api.get<{ version: string }>("/api/config/version");
  return res.version;
}

export async function getEnabledOAuthProviders() {
  return api.get<{ google: boolean; discord: boolean; facebook: boolean }>(
    "/api/config/oauth-providers"
  );
}
