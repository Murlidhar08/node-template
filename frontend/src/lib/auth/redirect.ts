import { UserStatus, Currency, ThemeMode } from "@/types/enums";

export interface AuthRedirectUser {
  banned?: boolean | null;
  banReason?: string | null;
  status?: UserStatus | string | null;
}

const NON_PRESERVABLE_PATHS = [
  "/login",
  "/signup",
  "/signout",
  "/setup",
  "/two-factor",
  "/forgot-password",
  "/reset-password",
  "/confirm-delete-account",
  "/error",
  "/banned",
  "/suspended",
  "/pending-approval",
  "/expired",
  "/unauthorized",
  "/server-error",
  "/api",
];

export function sanitizeCallbackUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl || typeof rawUrl !== "string") return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return undefined;
    const cleanPath = parsed.pathname;
    if (
      cleanPath === "/" ||
      NON_PRESERVABLE_PATHS.some(
        (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
      )
    ) {
      return undefined;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return undefined;
  }
}

export function buildLoginUrl(callbackUrl?: string | null): string {
  const safeCallbackUrl = sanitizeCallbackUrl(callbackUrl);
  if (!safeCallbackUrl || safeCallbackUrl === "/dashboard") {
    return "/login";
  }
  return `/login?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`;
}

export function getAuthenticatedRedirectPath(
  user?: AuthRedirectUser | null,
  callbackUrl?: string | null
): string {
  if (!user) return buildLoginUrl(callbackUrl);
  if (user.banned || user.status === UserStatus.banned) {
    const reason = user.banReason ? `?reason=${encodeURIComponent(user.banReason)}` : "";
    return `/banned${reason}`;
  }
  if (user.status === UserStatus.pendingapproval) return "/pending-approval";
  if (user.status === UserStatus.suspended) return "/suspended";
  return sanitizeCallbackUrl(callbackUrl) || "/dashboard";
}

export interface SessionUserSettings {
  currency: Currency;
  locale: string;
  dateFormat: string;
  timeFormat: string;
  language: string;
  theme: ThemeMode;
  debug: boolean;
}
