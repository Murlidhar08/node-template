import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { NotFoundError } from "../errors";
import { getAbsolutePath, getRelativePath } from "../lib/file-operations";
import { prisma } from "../lib/prisma";
import { hasRequestPermission, requireActiveSession } from "../middleware/auth.middleware";
import { asyncHandler } from "../utils/helpers";

export const filesRouter = Router();

const CONTENT_TYPE_MAP: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  ogg: "video/ogg",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const PREVIEWABLE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "pdf",
  "mp4",
  "webm",
  "ogg",
]);

filesRouter.get(
  "/*filePath",
  asyncHandler(async (req, res) => {
    const session = await requireActiveSession(req);
    const rawParam = req.params.filePath;
    const pathSegments = Array.isArray(rawParam)
      ? rawParam
      : typeof rawParam === "string"
        ? rawParam.split("/")
        : [];

    if (pathSegments.length === 0) {
      throw new NotFoundError("File not found");
    }

    for (const segment of pathSegments) {
      if (
        !segment ||
        segment === "." ||
        segment === ".." ||
        segment.startsWith(".") ||
        segment.includes("/") ||
        segment.includes("\\") ||
        segment.includes("%") ||
        segment.includes("\0")
      ) {
        throw new NotFoundError("File not found");
      }
    }

    const rawPath = pathSegments.join("/");
    const absolutePath = getAbsolutePath(rawPath);
    const canonicalRelativePath = getRelativePath(absolutePath);

    if (!fs.existsSync(absolutePath)) {
      throw new NotFoundError("File not found");
    }
    const stat = fs.statSync(absolutePath);
    if (!stat.isFile()) {
      throw new NotFoundError("File not found");
    }

    const isAvatar = /^profile\/[^/]+$/.test(canonicalRelativePath);
    if (!isAvatar) {
      const doc = await prisma.userDocument.findFirst({
        where: {
          OR: [
            { documentRelativePath: canonicalRelativePath },
            { documentRelativePath: `/api/files/${canonicalRelativePath}` },
          ],
        },
        select: { userId: true },
      });

      const hasStorageRead = await hasRequestPermission(req, "storage", "read");
      const isOwner = doc?.userId === session.user.id;
      if (!isOwner && !hasStorageRead) {
        throw new NotFoundError("File not found");
      }
    }

    const fileName = path.basename(absolutePath);
    const extension = fileName.split(".").pop()?.toLowerCase() || "";
    const contentType = CONTENT_TYPE_MAP[extension] || "application/octet-stream";
    const disposition =
      PREVIEWABLE_EXTENSIONS.has(extension) && extension !== "svg" ? "inline" : "attachment";

    res.set({
      "Content-Type": contentType,
      "Content-Length": stat.size.toString(),
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });

    const stream = fs.createReadStream(absolutePath);
    stream.on("error", () => {
      if (!res.headersSent) res.status(404).end();
    });
    stream.pipe(res);
  })
);
