import { api } from "@/lib/api-client";
import type { AdminAppConfigData, UpdateSource } from "@/types/app-config";

export interface UpdateAppConfigPayload {
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpPass?: string | null;
  smtpSecure?: boolean;
  fromEmail?: string | null;
  updateFrom?: UpdateSource;
}

export interface UpsertAppConfigEntryPayload {
  id: string;
  value?: string | null;
}

export interface TestSmtpPayload {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: boolean;
  fromEmail?: string | null;
  toEmail: string;
}

export async function getAdminAppConfig(): Promise<AdminAppConfigData> {
  return api.get<AdminAppConfigData>("/api/admin/app-config");
}

export async function updateAppConfig(data: UpdateAppConfigPayload) {
  return api.put<{ success: boolean }>("/api/admin/app-config", data);
}

export async function upsertAppConfigEntry(data: UpsertAppConfigEntryPayload) {
  return api.put<{ success: boolean }>("/api/admin/app-config/entries", data);
}

export async function deleteAppConfigEntry(id: string) {
  return api.delete<{ success: boolean }>(
    `/api/admin/app-config/entries/${encodeURIComponent(id)}`
  );
}

export async function testSmtpConfig(data: TestSmtpPayload) {
  return api.post<{ success: boolean }>("/api/admin/app-config/test-smtp", data);
}
