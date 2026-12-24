import { authClient, purgeClientCaches } from "./auth-client";
import { onIdentityChange } from "./identity-sync";
import { signOutCurrentAccount } from "@/api/user.api";
import type { QueryClient } from "@tanstack/react-query";

export async function signOutThisAccount(queryClient?: QueryClient | null) {
  try {
    await purgeClientCaches();
    await signOutCurrentAccount();
  } catch (err) {
    console.warn("signOutCurrentAccount failed, falling back to client revoke:", err);
    try {
      const session = await authClient.getSession();
      if (session?.data?.session?.token) {
        await authClient.multiSession.revoke({ sessionToken: session.data.session.token });
      }
    } catch (fallbackErr) {
      console.error("Fallback client session revocation failed:", fallbackErr);
    }
  } finally {
    onIdentityChange(queryClient);
    window.location.assign("/dashboard");
  }
}

export async function signOutAllAccounts(queryClient?: QueryClient | null) {
  try {
    await purgeClientCaches();
    await authClient.signOut();
  } catch (err) {
    console.error("Sign out all accounts failed:", err);
  } finally {
    onIdentityChange(queryClient);
    window.location.assign("/login");
  }
}
