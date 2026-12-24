import {
  getAppVersion,
  getEnabledOAuthProviders,
  getListSessions,
  getListUserAccounts,
  getUserSettings,
  upsertUserSettings,
} from "@/api/user-settings.api";
import type { UserSettingsInput } from "@/types/user";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "./keys";

export const useUserSettings = () => {
  return useQuery({
    queryKey: QUERY_KEYS.settings.userSettings,
    queryFn: () => getUserSettings(),
  });
};

export const useListUserAccounts = () => {
  return useQuery({
    queryKey: QUERY_KEYS.settings.userAccounts,
    queryFn: () => getListUserAccounts(),
  });
};

export const useListSessions = () => {
  return useQuery({
    queryKey: QUERY_KEYS.settings.userSessions,
    queryFn: () => getListSessions(),
  });
};

export const useAppVersion = () => {
  return useQuery({
    queryKey: QUERY_KEYS.settings.appVersion,
    queryFn: () => getAppVersion(),
    staleTime: Infinity,
  });
};

export const useEnabledOAuthProviders = () => {
  return useQuery({
    queryKey: QUERY_KEYS.settings.oauthProviders,
    queryFn: () => getEnabledOAuthProviders(),
    staleTime: 60 * 60 * 1000,
  });
};

export const useUpsertUserSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UserSettingsInput) => upsertUserSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.settings.userSettings });
    },
  });
};
