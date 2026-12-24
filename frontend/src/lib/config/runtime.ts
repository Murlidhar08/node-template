export type PublicRuntimeConfig = Record<string, string | boolean>;

export const DEFAULT_PUBLIC_CONFIG: PublicRuntimeConfig = {
  TURNSTILE_SITE_KEY: import.meta.env.VITE_TURNSTILE_SITE_KEY || "",
};

declare global {
  interface Window {
    __RUNTIME_CONFIG__?: PublicRuntimeConfig;
  }
}

export function getPublicRuntimeConfig(): PublicRuntimeConfig {
  if (typeof window !== "undefined" && window.__RUNTIME_CONFIG__) {
    return {
      ...DEFAULT_PUBLIC_CONFIG,
      ...window.__RUNTIME_CONFIG__,
    };
  }
  return DEFAULT_PUBLIC_CONFIG;
}
