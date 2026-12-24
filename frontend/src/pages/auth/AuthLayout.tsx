import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { getSetupStatus } from "@/api/setup.api";
import { BuildVersion } from "@/components/auth/build-version";
import { TurnstileProvider } from "@/components/providers/turnstile-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { envClient } from "@/lib/env.client";
import { usePathname, useRouter } from "@/lib/navigation";

export function AuthLayout() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((res) => {
        if (!active) return;
        if (pathname !== "/setup" && res.setupRequired) {
          router.replace("/setup");
        } else if (pathname === "/setup" && !res.setupRequired) {
          router.replace("/login");
        }
      })
      .catch(() => {
        // Leave user on page if backend is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, [pathname, router]);

  return (
    <TurnstileProvider siteKey={envClient.TURNSTILE_SITE_KEY}>
      <div className="min-h-dvh bg-background text-foreground transition-colors duration-300">
        <div className="absolute top-4 right-4 z-50">
          <ThemeToggle />
        </div>
        <main className="w-full h-dvh overflow-hidden">
          <Outlet />
        </main>
        <BuildVersion />
      </div>
    </TurnstileProvider>
  );
}
