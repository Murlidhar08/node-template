import {
  adminRevokeSession,
  checkSystemUpdate,
  getAdminDashboardSummary,
  triggerSystemUpdate,
} from "@/api/admin-dashboard.api";
import { updateUserStatus } from "@/api/admin.api";
import type { UserStatus } from "@/types/enums";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "./keys";

export const useAdminDashboard = () => {
  return useQuery({
    queryKey: QUERY_KEYS.admin.dashboard,
    queryFn: () => getAdminDashboardSummary(),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
};

export const useAdminDashboardSummary = useAdminDashboard;

export const useAdminRevokeSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => adminRevokeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.dashboard });
    },
  });
};

export const useAdminDashboardUpdateStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: UserStatus }) =>
      updateUserStatus(userId, status),
    onSuccess: (_data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.users });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user.detail(userId) });
    },
  });
};

export const useAdminQuickUpdateStatus = useAdminDashboardUpdateStatus;

export const useSystemUpdateStatus = () => {
  return useQuery({
    queryKey: QUERY_KEYS.admin.systemUpdate,
    queryFn: () => checkSystemUpdate(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};

export const useCheckSystemUpdateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => checkSystemUpdate(),
    onSuccess: (data) => {
      queryClient.setQueryData(QUERY_KEYS.admin.systemUpdate, data);
    },
  });
};

export const useTriggerSystemUpdate = () => {
  return useMutation({
    mutationFn: () => triggerSystemUpdate(),
  });
};

export const useTriggerSystemUpdateMutation = useTriggerSystemUpdate;
