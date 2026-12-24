import { sanitizeCallbackUrl } from "@/lib/auth/redirect";
import { useSearchParams } from "@/lib/navigation";
import TwoFactorClient from "./two-factor/components/two-factor-client";

export function TwoFactorPage() {
  const searchParams = useSearchParams();
  const safeCallbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));

  return <TwoFactorClient callbackUrl={safeCallbackUrl} />;
}
