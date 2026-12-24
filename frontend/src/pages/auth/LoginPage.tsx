import { useEffect } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { useEnabledOAuthProviders } from "@/hooks/queries/settings";
import { useSession } from "@/lib/auth/auth-client";
import { getAuthenticatedRedirectPath, sanitizeCallbackUrl } from "@/lib/auth/redirect";
import { useRouter, useSearchParams } from "@/lib/navigation";
import LoginForm from "./login/components/login-form";

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAddAccount = searchParams.get("add_account") === "1";
  const safeCallbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));
  const { data: session, isPending } = useSession();
  const { data: oauthProviders } = useEnabledOAuthProviders();

  useEffect(() => {
    if (!isAddAccount && !isPending && session?.user) {
      router.replace(getAuthenticatedRedirectPath(session.user, safeCallbackUrl));
    }
  }, [isAddAccount, isPending, session, safeCallbackUrl, router]);

  if (!isAddAccount && isPending) {
    return <LoadingScreen />;
  }

  return (
    <LoginForm
      providers={
        oauthProviders ?? {
          google: false,
          discord: false,
          facebook: false,
        }
      }
      isAddAccount={isAddAccount}
      initialErrorCode={searchParams.get("error") ?? undefined}
      callbackUrl={safeCallbackUrl}
    />
  );
}
