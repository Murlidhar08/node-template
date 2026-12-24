import {
  deleteStorageItem,
  getStorageItems,
  moveStorageItem,
  renameStorageItem,
} from "@/api/storage.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "./keys";

export const useStorageItems = (path: string = "", enabled: boolean = true) => {
  return useQuery({
    queryKey: QUERY_KEYS.admin.storage.byPath(path),
    queryFn: () => getStorageItems(path),
    enabled,
  });
};

export const useRenameStorageItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ oldPath, newName }: { oldPath: string; newName: string }) =>
      renameStorageItem(oldPath, newName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.storage.all });
    },
  });
};

export const useDeleteStorageItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ relativePath, isDir }: { relativePath: string; isDir: boolean }) =>
      deleteStorageItem(relativePath, isDir),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.storage.all });
    },
  });
};

export const useMoveStorageItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ oldPath, newDirPath }: { oldPath: string; newDirPath: string }) =>
      moveStorageItem(oldPath, newDirPath),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.admin.storage.all });
    },
  });
};
