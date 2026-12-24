import "@winkfold/avatars/styles.css";
import { WinkfoldProvider } from "@winkfold/avatars";
import type { ReactNode } from "react";
import { ConfirmProvider } from "./confirm-provider";
import { PromptProvider } from "./prompt-provider";
import { QueryProvider } from "./query-provider";
import { ThemeProvider } from "./theme-provider";

export * from "./confirm-provider";
export * from "./header-provider";
export * from "./sidebar-provider";
export * from "./prompt-provider";
export * from "./query-provider";
export * from "./theme-provider";
export { TurnstileProvider, useTurnstileContext } from "./turnstile-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <QueryProvider>
        <WinkfoldProvider embedStyles={false}>
          <ConfirmProvider>
            <PromptProvider>{children}</PromptProvider>
          </ConfirmProvider>
        </WinkfoldProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
