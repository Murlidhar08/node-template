import { passkeyClient } from "@better-auth/passkey/client";
import {
  adminClient,
  lastLoginMethodClient,
  multiSessionClient,
  twoFactorClient,
  usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { API_BASE_URL } from "@/lib/api-client";
import { ac, roles } from "./permissions";
import { sanitizeCallbackUrl } from "./redirect";
import type { ClientSessionData } from "./types";

const baseURL = API_BASE_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173");

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    twoFactorClient({
      onTwoFactorRedirect: () => {
        const params = new URLSearchParams(window.location.search);
        const safeCallbackUrl = sanitizeCallbackUrl(params.get("callbackUrl"));
        const target = safeCallbackUrl
          ? `/two-factor?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`
          : "/two-factor";
        window.location.href = target;
      },
    }),
    lastLoginMethodClient(),
    adminClient({
      ac,
      roles,
    }),
    passkeyClient(),
    multiSessionClient(),
    usernameClient(),
  ],
});

export * from "./permissions";

export const purgeClientCaches = async () => {
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    } catch {
      // Ignore cache deletion errors
    }
  }
};

export const useSession = () => {
  const result = authClient.useSession();
  return {
    ...result,
    data: result.data as unknown as ClientSessionData | null,
  };
};

export const { signIn, signUp, getSession, resetPassword } = authClient;

export const signOut: typeof authClient.signOut = async (options) => {
  await purgeClientCaches();
  return authClient.signOut(options);
};

type SocialProvider = "google" | "discord" | "facebook";

export const signInWithSocial = async (provider: SocialProvider, callbackURL?: string) => {
  const safeCallbackUrl = sanitizeCallbackUrl(callbackURL) || "/dashboard";
  const resolvedCallbackUrl = safeCallbackUrl.startsWith("http")
    ? safeCallbackUrl
    : `${window.location.origin}${safeCallbackUrl}`;
  return await authClient.signIn.social({
    provider,
    callbackURL: resolvedCallbackUrl,
  });
};

export const signInWithGoogle = async (callbackURL?: string) =>
  await signInWithSocial("google", callbackURL);
export const signInWithDiscord = async (callbackURL?: string) =>
  await signInWithSocial("discord", callbackURL);
export const signInWithFacebook = async (callbackURL?: string) =>
  await signInWithSocial("facebook", callbackURL);

export * from "./signout";
export * from "./identity-sync";
