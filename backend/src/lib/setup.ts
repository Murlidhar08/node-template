import crypto from "node:crypto";
import { envServer } from "../config/env";
import { prisma } from "./prisma";

let lastLoggedToken: string | null = null;

export function printSetupTokenLog(token: string, source: string = "active setup session") {
  const line = "═".repeat(68);
  const banner = [
    line,
    "                    FIRST-TIME INSTANCE SETUP                       ",
    "",
    "  A setup token is required to initialize the administrator account.",
    `  SETUP_TOKEN (${source}):`,
    "",
    `  ${token}`,
    "",
    `  Navigate to ${envServer.FRONTEND_URL}/setup and paste this token.`,
    line,
  ].join("\n");

  process.stdout.write(`\n${banner}\n\n`);
}

export async function getOrGenerateSetupToken(forceLog: boolean = false): Promise<string> {
  if (envServer.SETUP_TOKEN && envServer.SETUP_TOKEN.trim().length > 0) {
    const envToken = envServer.SETUP_TOKEN.trim();
    if (forceLog || lastLoggedToken !== envToken) {
      lastLoggedToken = envToken;
      printSetupTokenLog(envToken, "environment variable");
    }
    return envToken;
  }

  try {
    const existing = await prisma.verification.findUnique({ where: { id: "setup_token" } });
    if (existing && existing.value && new Date(existing.expiresAt) > new Date()) {
      if (forceLog || lastLoggedToken !== existing.value) {
        lastLoggedToken = existing.value;
        printSetupTokenLog(existing.value, "active setup session");
      }
      return existing.value;
    }

    const generatedToken = crypto.randomBytes(16).toString("hex");
    await prisma.verification.upsert({
      where: { id: "setup_token" },
      update: {
        value: generatedToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      create: {
        id: "setup_token",
        identifier: "setup_token",
        value: generatedToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    lastLoggedToken = generatedToken;
    printSetupTokenLog(generatedToken, "randomly generated");
    return generatedToken;
  } catch (error) {
    console.error("[SETUP] Failed to persist generated setup token in database:", error);
    const fallbackToken = crypto.randomBytes(16).toString("hex");
    if (forceLog || lastLoggedToken !== fallbackToken) {
      lastLoggedToken = fallbackToken;
      printSetupTokenLog(fallbackToken, "in-memory fallback");
    }
    return fallbackToken;
  }
}

export async function validateSetupToken(providedToken?: string | null): Promise<boolean> {
  if (!providedToken || typeof providedToken !== "string") return false;
  const expectedToken = await getOrGenerateSetupToken();
  const trimmedProvided = providedToken.trim();
  const trimmedExpected = expectedToken.trim();
  if (trimmedProvided.length !== trimmedExpected.length) return false;

  try {
    return crypto.timingSafeEqual(Buffer.from(trimmedProvided), Buffer.from(trimmedExpected));
  } catch {
    return false;
  }
}

export async function clearSetupToken(): Promise<void> {
  lastLoggedToken = null;
  await prisma.verification.delete({ where: { id: "setup_token" } }).catch(() => {});
}

export async function isSetupRequired(logTokenIfRequired: boolean = false) {
  try {
    const userCount = await prisma.user.count();
    const required = userCount === 0;
    if (required) {
      await getOrGenerateSetupToken(logTokenIfRequired);
    }
    return required;
  } catch (error: any) {
    if (error.code !== "ECONNREFUSED") {
      console.error("Error checking setup status:", error);
    }
    return false;
  }
}
