import { useEffect, useMemo } from "react";
import { Outlet } from "react-router-dom";
import { AppContentScrollArea } from "@/components/app-content-scroll-area";
import { AppHeader, HeaderProvider } from "@/components/header";
import { LayoutTransitions } from "@/components/layout/layout-transitions";
import { LoadingScreen } from "@/components/loading-screen";
import { NavBar } from "@/components/navbar/nav-bar";
import { SidebarProvider } from "@/components/providers";
import { UserConfigProvider } from "@/components/providers/user-config-provider";
import { AppMobileTab } from "@/components/tab";
import { useSession } from "@/lib/auth/auth-client";
import { buildLoginUrl, getAuthenticatedRedirectPath } from "@/lib/auth/redirect";
import { DEFAULT_USER_SETTINGS } from "@/lib/config/constants";
import { DEFAULT_CONFIG } from "@/lib/config/repo";
import { setActiveLanguage } from "@/lib/languages/i18n";
import { usePathname, useRouter } from "@/lib/navigation";

export function AppLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      const current = `${pathname}${window.location.search}`;
      router.replace(buildLoginUrl(current));
      return;
    }
    const statusRedirect = getAuthenticatedRedirectPath(session.user);
    if (statusRedirect !== "/dashboard") {
      router.replace(statusRedirect);
    }
  }, [isPending, session, pathname, router]);

  const userConfig = useMemo(() => {
    const s = session?.session?.userSettings;
    return {
      currency: s?.currency ?? DEFAULT_USER_SETTINGS.currency,
      locale: s?.locale ?? DEFAULT_USER_SETTINGS.locale,
      dateFormat: s?.dateFormat ?? DEFAULT_USER_SETTINGS.dateFormat,
      timeFormat: s?.timeFormat ?? DEFAULT_USER_SETTINGS.timeFormat,
      language: s?.language ?? DEFAULT_USER_SETTINGS.language,
      theme: s?.theme ?? DEFAULT_USER_SETTINGS.theme,
      debug: s?.debug ?? DEFAULT_USER_SETTINGS.debug,
    };
  }, [session?.session?.userSettings]);

  if (userConfig.language) {
    setActiveLanguage(userConfig.language);
  }

  if (isPending || !session?.user) {
    return <LoadingScreen />;
  }

  return (
    <UserConfigProvider config={userConfig}>
      <HeaderProvider>
        <SidebarProvider>
          <div className="h-dvh bg-background text-foreground transition-colors duration-300 overflow-hidden">
            <div className="flex h-full">
              <NavBar />
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <AppHeader />
                <AppContentScrollArea>
                  <LayoutTransitions>
                    <Outlet />
                  </LayoutTransitions>
                </AppContentScrollArea>
              </div>
            </div>
            {DEFAULT_CONFIG.BOTTOM_NAV && <AppMobileTab />}
          </div>
        </SidebarProvider>
      </HeaderProvider>
    </UserConfigProvider>
  );
}
