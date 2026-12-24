import { lazy, Suspense, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AUTH_CHANNEL_NAME, AUTH_STORAGE_KEY, getTabId } from "@/lib/auth/identity-sync";

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((mod) => ({
        default: mod.ReactQueryDevtools,
      }))
    )
  : () => null;

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  useEffect(() => {
    const currentTabId = getTabId();
    const handleIdentitySync = () => {
      queryClient.clear();
      window.location.reload();
    };

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      try {
        channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (
            event.data?.type === "AUTH_IDENTITY_CHANGED" &&
            event.data?.senderId &&
            event.data.senderId !== currentTabId
          ) {
            handleIdentitySync();
          }
        };
      } catch (e) {
        console.warn("Failed to attach BroadcastChannel:", e);
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data?.senderId && data.senderId === currentTabId) return;
        } catch {
          // ignore
        }
        handleIdentitySync();
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      channel?.close();
      window.removeEventListener("storage", handleStorage);
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
