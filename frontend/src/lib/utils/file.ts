import { apiUrl } from "@/lib/api-client";

export function getFileUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  let cleanPath = path.trim().replace(/^\/+/, "");
  if (cleanPath.startsWith("uploads/")) {
    cleanPath = cleanPath.replace(/^uploads\//, "");
  }

  if (cleanPath.startsWith("api/files/")) {
    return apiUrl(`/${cleanPath}`);
  }

  return apiUrl(`/api/files/${cleanPath}`);
}
