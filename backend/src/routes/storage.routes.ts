import { Router } from "express";
import { z } from "zod";
import {
  deleteDirectory,
  deleteFile,
  listDirectoryContents,
  moveFile,
  renameItem,
} from "../lib/file-operations";
import { requirePermission } from "../middleware/auth.middleware";
import { apiSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/helpers";

export const storageRouter = Router();

storageRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "storage", "read");
    const relativePath = typeof req.query.path === "string" ? req.query.path : "";
    const items = await listDirectoryContents(relativePath);
    return apiSuccess(res, items);
  })
);

storageRouter.patch(
  "/rename",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "storage", "write");
    const { oldPath, newName } = z
      .object({
        oldPath: z.string().min(1),
        newName: z.string().min(1),
      })
      .parse(req.body ?? {});
    const result = await renameItem(oldPath, newName);
    return apiSuccess(res, result);
  })
);

storageRouter.post(
  "/move",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "storage", "move");
    const { oldPath, newDirPath } = z
      .object({
        oldPath: z.string().min(1),
        newDirPath: z.string(),
      })
      .parse(req.body ?? {});
    const result = await moveFile(oldPath, newDirPath);
    return apiSuccess(res, result);
  })
);

storageRouter.delete(
  "/",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "storage", "delete");
    const { relativePath, isDir } = z
      .object({
        relativePath: z.string().min(1),
        isDir: z.boolean().default(false),
      })
      .parse(req.body ?? {});

    const result = isDir
      ? await deleteDirectory(relativePath)
      : await deleteFile(relativePath);
    return apiSuccess(res, result);
  })
);
