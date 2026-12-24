import type { NextFunction, Request, Response } from "express";
import { envServer, getAllowedOrigins } from "../config/env";

function wildcardToRegex(pattern: string): RegExp {
  const escaped = pattern
    .trim()
    .replace(/\/+$/, "")
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, "[a-zA-Z0-9.-]+");
  return new RegExp(`^${escaped}$`);
}

const VALID_HOST_HEADER_REGEX = /^(?:\[[0-9a-fA-F:]+\]|[a-zA-Z0-9.-]+)(?::\d{1,5})?$/;
const LOOPBACK_HOST_REGEX = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;

function normalizeHttpOrigin(candidate: string): string | null {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function isValidOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers.host;

  if (!host || !VALID_HOST_HEADER_REGEX.test(host)) return false;

  const configuredEntries = getAllowedOrigins();
  const exactAllowedOrigins = new Set<string>();
  const wildcardPatterns: string[] = [];

  for (const entry of configuredEntries) {
    if (entry.includes("*")) {
      wildcardPatterns.push(entry);
    } else {
      const normalized = normalizeHttpOrigin(entry);
      if (normalized) exactAllowedOrigins.add(normalized);
    }
  }

  if (
    configuredEntries.length === 0 ||
    (envServer.NODE_ENV !== "production" && LOOPBACK_HOST_REGEX.test(host))
  ) {
    const httpHost = normalizeHttpOrigin(`http://${host}`);
    const httpsHost = normalizeHttpOrigin(`https://${host}`);
    if (httpHost) exactAllowedOrigins.add(httpHost);
    if (httpsHost) exactAllowedOrigins.add(httpsHost);
  }

  const matchesAllowed = (candidate: string) => {
    const normalizedCandidate = normalizeHttpOrigin(candidate);
    if (!normalizedCandidate) return false;
    if (exactAllowedOrigins.has(normalizedCandidate)) return true;
    return wildcardPatterns.some((pattern) => wildcardToRegex(pattern).test(normalizedCandidate));
  };

  if (origin) return matchesAllowed(origin);
  if (referer) return matchesAllowed(referer);

  // Fail closed for mutating API methods without Origin or Referer
  return false;
}

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  const isMutatingMethod = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const path = req.path;

  if (!isMutatingMethod || !path.startsWith("/api")) {
    return next();
  }

  // Better Auth enforces its own origin checks on /api/auth/* (except custom routes we mount below)
  if (
    path.startsWith("/api/auth/") &&
    path !== "/api/auth/confirm-delete-account"
  ) {
    return next();
  }

  if (!isValidOrigin(req)) {
    console.warn(
      `[Security] Blocked potential CSRF request from origin: ${req.headers.origin || req.headers.referer || "none"} on ${path}`
    );
    return res.status(403).json({
      success: false,
      error: {
        message: "Forbidden: Invalid or missing cross-origin request header",
        code: "CSRF_FORBIDDEN",
      },
    });
  }

  return next();
}
