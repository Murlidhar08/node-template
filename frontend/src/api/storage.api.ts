import { api } from "@/lib/api-client";
import type { StorageItem } from "@/types/storage";

export async function getStorageItems(relativePath: string = ""): Promise<StorageItem[]> {
  return api.get<StorageItem[]>(`/api/storage?path=${encodeURIComponent(relativePath)}`);
}

export async function renameStorageItem(oldPath: string, newName: string) {
  return api.patch<string>("/api/storage/rename", { oldPath, newName });
}

export async function deleteStorageItem(relativePath: string, isDir: boolean) {
  return api.delete<boolean>("/api/storage", { relativePath, isDir });
}

export async function moveStorageItem(oldPath: string, newDirPath: string) {
  return api.post<string>("/api/storage/move", { oldPath, newDirPath });
}
