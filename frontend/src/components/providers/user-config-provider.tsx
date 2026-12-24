import { Currency, ThemeMode } from "@/types/enums";
import { getActiveLanguage, setActiveLanguage } from "@/lib/languages/i18n";
import { setGlobalUserConfig } from "@/utility/global-user-config";
import { useTheme } from "./theme-provider";
import { createContext, useContext, useEffect, useState } from "react";

export interface UserSettingsContextValue {
  dateFormat: string;
  timeFormat: string;
  language: string;
  theme: ThemeMode;
  currency: Currency;
  locale: string;
  debug: boolean;
  setTheme: (theme: ThemeMode) => void;
  updateConfig: (
    updates: Partial<Omit<UserSettingsContextValue, "setTheme" | "updateConfig">>
  ) => void;
}

const UserConfigContext = createContext<UserSettingsContextValue | null>(null);

export const useUserConfig = (): UserSettingsContextValue => {
  const ctx = useContext(UserConfigContext);
  if (!ctx) {
    throw new Error("useUserConfig must be used inside UserConfigProvider");
  }
  return ctx;
};

export interface UserConfigProviderProps {
  config: Omit<UserSettingsContextValue, "setTheme" | "updateConfig">;
  children: React.ReactNode;
}

const THEME_MAP: Record<ThemeMode, string> = {
  [ThemeMode.AUTO]: "system",
  [ThemeMode.LIGHT]: "light",
  [ThemeMode.DARK]: "dark",
};

export function UserConfigProvider({ config, children }: UserConfigProviderProps) {
  const [state, setState] = useState(config);
  const [theme, setThemeState] = useState<ThemeMode>(config.theme);
  const { setTheme: setAppTheme } = useTheme();

  if (config?.language && getActiveLanguage() !== config.language) {
    setActiveLanguage(config.language);
    setGlobalUserConfig(config);
  }

  useEffect(() => {
    setState(config);
    setThemeState(config.theme);
  }, [config]);

  useEffect(() => {
    setActiveLanguage(state.language);
    setGlobalUserConfig(state);
  }, [state]);

  useEffect(() => {
    if (theme) {
      setAppTheme(THEME_MAP[theme]);
    }
  }, [theme, setAppTheme]);

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    setState((prev) => ({ ...prev, theme: newTheme }));
    setAppTheme(THEME_MAP[newTheme]);
  };

  const updateConfig = (
    updates: Partial<Omit<UserSettingsContextValue, "setTheme" | "updateConfig">>
  ) => {
    setState((prev) => {
      const next = { ...prev, ...updates };
      setActiveLanguage(next.language);
      setGlobalUserConfig(next);
      return next;
    });
  };

  return (
    <UserConfigContext.Provider value={{ ...state, theme, setTheme, updateConfig }}>
      {children}
    </UserConfigContext.Provider>
  );
}
