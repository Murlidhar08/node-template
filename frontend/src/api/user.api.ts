import { api } from "@/lib/api-client";
import type { DeviceAccountItem } from "@/types/user";

export async function getCurrentUser() {
  return api.get<any>("/api/users/me");
}

export async function getDeviceSessions() {
  return api.get<any[]>("/api/users/device-sessions");
}

export async function setActiveSession(sessionToken: string) {
  return api.post<any>("/api/users/device-sessions/active", { sessionToken });
}

export async function revokeSession(sessionToken: string) {
  return api.delete<any>("/api/users/device-sessions", { sessionToken });
}

export async function listDeviceAccounts(): Promise<DeviceAccountItem[]> {
  return api.get<DeviceAccountItem[]>("/api/users/device-accounts");
}

export async function switchAccount(sessionId: string) {
  return api.post<{ success: boolean }>("/api/users/device-accounts/switch", { sessionId });
}

export async function revokeDeviceAccount(sessionId: string) {
  return api.delete<{ success: boolean }>(
    `/api/users/device-accounts/${encodeURIComponent(sessionId)}`
  );
}

export async function signOutCurrentAccount() {
  return api.post<{ success: boolean }>("/api/users/device-accounts/signout-current");
}

export async function uploadProfileImage(formData: FormData, userId?: string) {
  if (userId) formData.set("userId", userId);
  return api.post<{ filePath: string }>("/api/users/profile-image", formData);
}

export async function removeUserProfile(userId: string) {
  return api.delete<boolean>(`/api/users/${encodeURIComponent(userId)}/profile-image`);
}

export async function getUserById(userId: string) {
  return api.get<any>(`/api/users/${encodeURIComponent(userId)}`);
}

export async function createUser(data: any) {
  return api.post<any>("/api/users", data);
}

export async function updateUser(id: string, data: any) {
  return api.patch<any>(`/api/users/${encodeURIComponent(id)}`, data);
}

export async function deleteUser(userId: string) {
  return api.delete<any>(`/api/users/${encodeURIComponent(userId)}`);
}

export async function removeUserRole(userId: string, roleToRemove: string) {
  return api.delete<{ success: boolean; deletedUser: boolean; remainingRoles?: string[] }>(
    `/api/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleToRemove)}`
  );
}

export async function checkUsernameUnique(username: string, excludeUserId?: string): Promise<boolean> {
  const params = new URLSearchParams({ username });
  if (excludeUserId) params.set("excludeUserId", excludeUserId);
  const res = await api.get<{ unique: boolean }>(`/api/users/check-username?${params}`);
  return res.unique;
}

export async function checkContactNoUnique(contactNo: string, excludeUserId?: string): Promise<boolean> {
  const params = new URLSearchParams({ contactNo });
  if (excludeUserId) params.set("excludeUserId", excludeUserId);
  const res = await api.get<{ unique: boolean }>(`/api/users/check-contact?${params}`);
  return res.unique;
}

export async function uploadUserDocument(userId: string, formData: FormData) {
  return api.post<any>(`/api/users/${encodeURIComponent(userId)}/documents`, formData);
}

export async function deleteUserDocument(documentId: string) {
  return api.delete<any>(`/api/users/documents/${encodeURIComponent(documentId)}`);
}

export async function getUserDocuments(userId: string) {
  return api.get<any[]>(`/api/users/${encodeURIComponent(userId)}/documents`);
}

export async function renameUserDocument(documentId: string, newName: string) {
  return api.patch<any>(`/api/users/documents/${encodeURIComponent(documentId)}`, { newName });
}
