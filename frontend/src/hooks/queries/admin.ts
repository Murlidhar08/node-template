import {
  comprehensiveDeleteUser,
  getAdminUsers,
  updateUserStatus,
} from "@/api/admin.api";
import {
  deleteAppConfigEntry,
  getAdminAppConfig,
  testSmtpConfig,
  updateAppConfig,
  upsertAppConfigEntry,
  type TestSmtpPayload,
  type UpdateAppConfigPayload,
  type UpsertAppConfigEntryPayload,
} from "@/api/app-config.api";
import type { UserStatus } from "@/types/enums";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "./keys";

export const useAdminUsers = () => {
  return useQuery({
    queryKey: QUERY_KEYS.admin.users,
    queryFn: () => getAdminUsers(),
  });
};

export const useAppConfig = () => {
  return useQuery({
    queryKey: QUERY_KEYS.admin.appConfig,
    queryFn: () => getAdminAppConfig(),
  });
};

export const useUpdateAppConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateAppConfigPayload) => updateAppConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.appConfig });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.systemUpdate });
    },
  });
};

export const useUpsertAppConfigEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpsertAppConfigEntryPayload) => upsertAppConfigEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.appConfig });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.systemUpdate });
    },
  });
};

export const useDeleteAppConfigEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAppConfigEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.appConfig });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.dashboard });
    },
  });
};

export const useTestSmtpConfig = () => {
  return useMutation({
    mutationFn: (data: TestSmtpPayload) => testSmtpConfig(data),
  });
};

export const useComprehensiveDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => comprehensiveDeleteUser(userId),
    onSuccess: (_data, userId) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.users });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.detail(userId) });
    },
  });
};

export const useUpdateUserStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: UserStatus }) =>
      updateUserStatus(userId, status),
    onSuccess: (_data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.users });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.detail(userId) });
    },
  });
};
