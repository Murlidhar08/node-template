import { useEffect } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { useSession } from "@/lib/auth/auth-client";
import { getAuthenticatedRedirectPath, sanitizeCallbackUrl } from "@/lib/auth/redirect";
import { useRouter, useSearchParams } from "@/lib/navigation";
import { SignupForm } from "./signup/components/signup-form";

export function SignupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeCallbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(getAuthenticatedRedirectPath(session.user, safeCallbackUrl));
    }
  }, [isPending, session, safeCallbackUrl, router]);

  if (isPending) {
    return <LoadingScreen />;
  }

  return <SignupForm callbackUrl={safeCallbackUrl} />;
}
