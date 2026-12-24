export type PublicRuntimeConfig = Record<string, string | boolean>;

export const DEFAULT_PUBLIC_CONFIG: PublicRuntimeConfig = {
  TURNSTILE_SITE_KEY: "",
};

function parseEnvValue(value: string | undefined): string | boolean {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return value ?? "";
}

export function getPublicRuntimeConfig(): PublicRuntimeConfig {
  const runtimeConfig = Object.fromEntries(
    Object.entries(process.env)
      .filter(
        ([key]) =>
          key.startsWith("VITE_") ||
          key.startsWith("PUBLIC_") ||
          key === "TURNSTILE_SITE_KEY"
      )
      .map(([key, value]) => [key, parseEnvValue(value)])
  );

  return {
    ...DEFAULT_PUBLIC_CONFIG,
    ...runtimeConfig,
  };
}
