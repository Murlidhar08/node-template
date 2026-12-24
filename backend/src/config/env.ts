import { z } from "zod";
import { getPublicRuntimeConfig } from "./runtime";

const KNOWN_DEFAULT_SECRETS = new Set(["your-secret-key-must-be-changed"]);

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_URL: z.string().url("FRONTEND_URL must be a valid URL").default("http://localhost:5173"),

  ADVANCE_PASS_CHECK: z.enum(["true", "false"]).default("false"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters long"),
  BETTER_AUTH_URL: z.string().url("BETTER_AUTH_URL must be a valid URL"),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().optional(),
  TRUSTED_PROXIES: z.string().optional(),
  SETUP_TOKEN: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  DISCORD_CLIENT_ID: z.string().optional(),
  DISCORD_CLIENT_SECRET: z.string().optional(),
  FACEBOOK_CLIENT_ID: z.string().optional(),
  FACEBOOK_CLIENT_SECRET: z.string().optional(),

  TURNSTILE_SITE_KEY: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),

  UPDATE_WEBHOOK_URL: z.string().optional(),
  GITHUB_TOKEN: z.string().optional(),
  DOCKER_TOKEN: z.string().optional(),
});

const clientEnvSchema = z
  .object({
    TURNSTILE_SITE_KEY: z.string().optional(),
  })
  .catchall(z.union([z.string(), z.boolean()]));

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

function validateServerEnv(): ServerEnv {
  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    const formattedErrors = result.error.issues
      .map((issue) => `  - [${issue.path.join(".")}]: ${issue.message}`)
      .join("\n");

    const message =
      `Invalid or missing Server Environment Variables:\n` +
      `${formattedErrors}\n\n` +
      "Please check backend/.env or your container environment.";

    console.error(message);
    throw new Error(message);
  }

  const data = result.data;

  if (data.NODE_ENV === "production" && KNOWN_DEFAULT_SECRETS.has(data.BETTER_AUTH_SECRET)) {
    throw new Error("Insecure BETTER_AUTH_SECRET: Please generate a unique random secret.");
  }

  if (data.NODE_ENV === "production") {
    const hostname = new URL(data.BETTER_AUTH_URL).hostname;
    if (hostname === "0.0.0.0" || hostname === "[::]") {
      throw new Error("Invalid BETTER_AUTH_URL: Hostname cannot be 0.0.0.0 or [::] in production.");
    }
  }

  return data;
}

function validateClientEnv(): ClientEnv {
  const result = clientEnvSchema.safeParse(getPublicRuntimeConfig());
  if (!result.success) {
    const formattedErrors = result.error.issues
      .map((issue) => `  - [${issue.path.join(".")}]: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid Public Runtime Configuration:\n${formattedErrors}`);
  }
  return result.data;
}

let parsedServerEnv: ServerEnv | null = null;

export const env = {
  get server(): ServerEnv {
    if (!parsedServerEnv) {
      parsedServerEnv = validateServerEnv();
    }
    return parsedServerEnv;
  },
  get client(): ClientEnv {
    return validateClientEnv();
  },
};

export const envServer: ServerEnv = new Proxy({} as ServerEnv, {
  get(_target, prop: string | symbol) {
    if (typeof prop !== "string") return undefined;
    return env.server[prop as keyof ServerEnv];
  },
});

export function getAllowedOrigins(): string[] {
  const raw = [
    envServer.FRONTEND_URL,
    envServer.BETTER_AUTH_URL,
    ...(envServer.BETTER_AUTH_TRUSTED_ORIGINS
      ? envServer.BETTER_AUTH_TRUSTED_ORIGINS.split(",").map((s) => s.trim())
      : []),
  ].filter(Boolean) as string[];

  return Array.from(new Set(raw));
}
