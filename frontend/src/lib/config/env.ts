import { getPublicRuntimeConfig } from "./runtime";

export interface ClientEnv {
  TURNSTILE_SITE_KEY?: string;
  [key: string]: string | boolean | undefined;
}

export const envClient: ClientEnv = new Proxy({} as ClientEnv, {
  get(_target, prop: string | symbol) {
    if (typeof prop !== "string") return undefined;
    const cfg = getPublicRuntimeConfig();
    return cfg[prop];
  },
});

export const env = {
  get client(): ClientEnv {
    return getPublicRuntimeConfig();
  },
};
