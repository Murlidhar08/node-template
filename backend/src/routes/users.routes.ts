import crypto from "node:crypto";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { FILE_UPLOAD_LIMITS } from "../config/constants";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../errors";
import { UserDocumentType, UserStatus } from "../generated/prisma/enums";
import { logAudit } from "../lib/audit";
import { auth, getWebHeaders } from "../lib/auth";
import { deleteFile, uploadFileBuffer, validateMagicBytes } from "../lib/file-operations";
import { parseRoles, stringifyRoles } from "../lib/permissions";
import { prisma } from "../lib/prisma";
import { deleteUserAndAllData } from "../lib/user-cleanup";
import {
  assertNotLastAdmin,
  requireActiveSession,
  requirePermission,
  requireSelfOrPermission,
  requireValidSession,
} from "../middleware/auth.middleware";
import { uploadSingleFile } from "../middleware/upload.middleware";
import type { DeviceAccountItem } from "../types/user";
import { apiSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/helpers";

export const usersRouter = Router();

const ALLOWED_IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);
const ALLOWED_DOCUMENT_EXTENSIONS = new Set(["pdf", "png", "jpg", "jpeg", "webp"]);

const adminCreateUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  emailVerified: z
    .union([z.boolean(), z.string()])
    .transform((val) => (typeof val === "boolean" ? val : val === "true" || val === "yes"))
    .default(false),
  contactNo: z.string().nullable().optional(),
  username: z
    .string()
    .min(3)
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain alphanumeric characters, underscores, and dashes")
    .nullable()
    .optional(),
  status: z.nativeEnum(UserStatus).default(UserStatus.pendingapproval),
  occupation: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  role: z.string().optional(),
  roles: z.union([z.string(), z.array(z.string())]).optional(),
});

const adminUpdateUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
  email: z.string().email("Invalid email address").optional(),
  emailVerified: z
    .union([z.boolean(), z.string()])
    .transform((val) => (typeof val === "boolean" ? val : val === "true" || val === "yes"))
    .optional(),
  contactNo: z.string().nullable().optional(),
  username: z
    .string()
    .min(3)
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain alphanumeric characters, underscores, and dashes")
    .nullable()
    .optional(),
  status: z.nativeEnum(UserStatus).optional(),
  occupation: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  role: z.string().optional(),
  roles: z.union([z.string(), z.array(z.string())]).optional(),
});

function validateUserId(userId: string) {
  if (!userId || userId.includes("/") || userId.includes("\\") || userId.includes("..")) {
    throw new ValidationError("Invalid user ID");
  }
}

async function verifyAndSwitchDeviceSession(params: {
  req: any;
  res: any;
  actor: { id: string; email: string };
  matcher: (entry: any) => boolean;
}) {
  const reqHeaders = getWebHeaders(params.req);
  const rawSessions = await auth.api.listDeviceSessions({ headers: reqHeaders });
  const target = rawSessions.find(params.matcher);

  if (!target) {
    throw new NotFoundError("Selected account session was not found on this device");
  }
  if ((target.session as { impersonatedBy?: string | null }).impersonatedBy) {
    throw new ForbiddenError("Cannot switch directly into an impersonated session");
  }

  const targetUserDb = await prisma.user.findUnique({
    where: { id: target.user.id },
    select: { id: true, email: true, banned: true, status: true },
  });

  if (targetUserDb?.banned || targetUserDb?.status === UserStatus.banned) {
    throw new ForbiddenError("Cannot switch to a banned account");
  }
  if (targetUserDb?.status === UserStatus.suspended) {
    throw new ForbiddenError("Cannot switch to a suspended account");
  }

  const response = await auth.api.setActiveSession({
    body: { sessionToken: target.session.token },
    headers: reqHeaders,
    asResponse: true,
  });

  response.headers.getSetCookie?.().forEach((cookie) => {
    params.res.append("Set-Cookie", cookie);
  });

  await logAudit({
    actorId: params.actor.id,
    actorEmail: params.actor.email,
    action: "ACCOUNT_SWITCH",
    targetId: target.user.id,
    metadata: {
      fromEmail: params.actor.email,
      toEmail: target.user.email,
      targetSessionId: target.session.id,
    },
  });

  return await response.json().catch(() => ({ success: true }));
}

// --- Current User & Session Routes ---

usersRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const session = await requireActiveSession(req);
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        contactNo: true,
        role: true,
        createdAt: true,
        username: true,
      },
    });
    return apiSuccess(res, user);
  })
);

usersRouter.get(
  "/device-sessions",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const sessions = await auth.api.listDeviceSessions({ headers: getWebHeaders(req) });
    return apiSuccess(res, sessions);
  })
);

usersRouter.post(
  "/device-sessions/active",
  asyncHandler(async (req, res) => {
    const { sessionToken } = z.object({ sessionToken: z.string().min(1) }).parse(req.body ?? {});
    const currentSession = await requireActiveSession(req);
    const result = await verifyAndSwitchDeviceSession({
      req,
      res,
      actor: currentSession.user,
      matcher: (entry) => entry.session.token === sessionToken,
    });
    return apiSuccess(res, result);
  })
);

usersRouter.delete(
  "/device-sessions",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const { sessionToken } = z.object({ sessionToken: z.string().min(1) }).parse(req.body ?? {});
    const result = await auth.api.revokeDeviceSession({
      body: { sessionToken },
      headers: getWebHeaders(req),
    });
    return apiSuccess(res, result);
  })
);

usersRouter.get(
  "/device-accounts",
  asyncHandler(async (req, res) => {
    const currentSession = await requireValidSession(req);
    const rawSessions = await auth.api.listDeviceSessions({ headers: getWebHeaders(req) });
    if (!rawSessions || rawSessions.length === 0) {
      return apiSuccess(res, [] satisfies DeviceAccountItem[]);
    }

    const userIds = rawSessions.map((s) => s.user.id);
    const dbUsers = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, status: true, banned: true, role: true },
    });
    const dbUserMap = new Map(dbUsers.map((u) => [u.id, u]));

    const items: DeviceAccountItem[] = rawSessions
      .filter((entry) => !(entry.session as any).impersonatedBy)
      .map((entry) => {
        const dbUser = dbUserMap.get(entry.user.id);
        const status = dbUser?.status ?? (entry.user as any).status ?? UserStatus.pendingapproval;
        const isBanned = Boolean(
          dbUser?.banned ?? (entry.user as any).banned ?? status === UserStatus.banned
        );
        return {
          sessionId: entry.session.id,
          userId: entry.user.id,
          name: entry.user.name,
          email: entry.user.email,
          image: entry.user.image,
          status,
          role: dbUser?.role ?? (entry.user as any).role ?? "user",
          isCurrent: entry.user.id === currentSession.user.id,
          isBanned,
          isSuspended: status === UserStatus.suspended,
          isPending: status === UserStatus.pendingapproval,
          isImpersonated: Boolean((entry.session as any).impersonatedBy),
          createdAt: new Date(entry.session.createdAt),
          expiresAt: new Date(entry.session.expiresAt),
        };
      });

    return apiSuccess(res, items);
  })
);

usersRouter.post(
  "/device-accounts/switch",
  asyncHandler(async (req, res) => {
    const { sessionId } = z.object({ sessionId: z.string().min(1) }).parse(req.body ?? {});
    const currentSession = await requireValidSession(req);
    await verifyAndSwitchDeviceSession({
      req,
      res,
      actor: currentSession.user,
      matcher: (entry) => entry.session.id === sessionId,
    });
    return apiSuccess(res, { success: true });
  })
);

usersRouter.post(
  "/device-accounts/signout-current",
  asyncHandler(async (req, res) => {
    const currentSession = await requireValidSession(req);
    const response = await auth.api.revokeDeviceSession({
      body: { sessionToken: currentSession.session.token },
      headers: getWebHeaders(req),
      asResponse: true,
    });

    response.headers.getSetCookie?.().forEach((cookie) => {
      res.append("Set-Cookie", cookie);
    });

    await logAudit({
      actorId: currentSession.user.id,
      actorEmail: currentSession.user.email,
      action: "ACCOUNT_SIGNOUT_SINGLE",
      targetId: currentSession.user.id,
      metadata: { sessionId: currentSession.session.id },
    });

    return apiSuccess(res, { success: true });
  })
);

usersRouter.delete(
  "/device-accounts/:sessionId",
  asyncHandler(async (req, res) => {
    const currentSession = await requireValidSession(req);
    const sessionId = String(req.params.sessionId);
    const reqHeaders = getWebHeaders(req);
    const rawSessions = await auth.api.listDeviceSessions({ headers: reqHeaders });
    const target = rawSessions.find((s) => s.session.id === sessionId);

    if (!target) {
      throw new NotFoundError("Session not found on this device");
    }

    const response = await auth.api.revokeDeviceSession({
      body: { sessionToken: target.session.token },
      headers: reqHeaders,
      asResponse: true,
    });

    response.headers.getSetCookie?.().forEach((cookie) => {
      res.append("Set-Cookie", cookie);
    });

    await logAudit({
      actorId: currentSession.user.id,
      actorEmail: currentSession.user.email,
      action: "ACCOUNT_REVOKE",
      targetId: target.user.id,
      metadata: {
        targetEmail: target.user.email,
        revokedSessionId: target.session.id,
      },
    });

    return apiSuccess(res, { success: true });
  })
);

// --- Uniqueness Checks ---

usersRouter.get(
  "/check-username",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const username = typeof req.query.username === "string" ? req.query.username : "";
    const excludeUserId =
      typeof req.query.excludeUserId === "string" ? req.query.excludeUserId : undefined;
    const user = await prisma.user.findFirst({
      where: {
        username,
        id: excludeUserId ? { not: excludeUserId } : undefined,
      },
      select: { id: true },
    });
    return apiSuccess(res, { unique: !user });
  })
);

usersRouter.get(
  "/check-contact",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const contactNo = typeof req.query.contactNo === "string" ? req.query.contactNo.trim() : "";
    if (!contactNo) return apiSuccess(res, { unique: true });

    const excludeUserId =
      typeof req.query.excludeUserId === "string" ? req.query.excludeUserId : undefined;
    const user = await prisma.user.findFirst({
      where: {
        contactNo,
        id: excludeUserId ? { not: excludeUserId } : undefined,
      },
      select: { id: true },
    });
    return apiSuccess(res, { unique: !user });
  })
);

// --- Profile Image Upload ---

usersRouter.post(
  "/profile-image",
  uploadSingleFile,
  asyncHandler(async (req, res) => {
    const session = await requireActiveSession(req);
    const requestedUserId =
      typeof req.body?.userId === "string" && req.body.userId.trim()
        ? req.body.userId.trim()
        : undefined;

    let targetUserId = session.user.id;
    if (requestedUserId && requestedUserId !== session.user.id) {
      await requirePermission(req, "user", "update");
      targetUserId = requestedUserId;
    }

    validateUserId(targetUserId);

    const file = req.file;
    if (!file) throw new ValidationError("No file uploaded");
    if (file.size <= 0 || file.size > FILE_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES) {
      throw new ValidationError("File size exceeds the maximum allowed limit (10MB)");
    }

    const rawExt = (file.originalname.split(".").pop() || "png").toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(rawExt)) {
      throw new ValidationError("Invalid image type. Permitted formats: PNG, JPG, JPEG, WEBP");
    }

    if (!validateMagicBytes(file.buffer, rawExt)) {
      throw new ValidationError(
        "Invalid image content: file signature does not match image extension"
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, image: true },
    });
    if (!user) throw new NotFoundError("Target user not found");

    const safeBaseName = path.basename(`${targetUserId}.${rawExt}`);
    const relativePath = await uploadFileBuffer(file.buffer, file.originalname, "profile", safeBaseName);
    const dbPath = `${relativePath}?v=${Date.now()}`;

    await prisma.user.update({
      where: { id: targetUserId },
      data: { image: dbPath },
    });

    if (user.image && !user.image.startsWith("http")) {
      const oldRelativePath = user.image.replace("/api/files/", "").split("?")[0];
      const safeUserIdPattern = targetUserId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const avatarPattern = new RegExp(`^profile\\/${safeUserIdPattern}\\.(png|jpg|jpeg|webp)$`, "i");
      if (avatarPattern.test(oldRelativePath) && oldRelativePath !== relativePath) {
        await deleteFile(oldRelativePath).catch((e) =>
          console.error("Failed to delete old profile image:", e)
        );
      }
    }

    return apiSuccess(res, { filePath: dbPath });
  })
);

// --- Document Mutation Routes (placed before /:userId) ---

usersRouter.patch(
  "/documents/:documentId",
  asyncHandler(async (req, res) => {
    const documentId = String(req.params.documentId);
    const { newName } = z.object({ newName: z.string().min(1) }).parse(req.body ?? {});

    if (newName.includes("/") || newName.includes("\\") || newName.includes("..")) {
      throw new ValidationError(
        "Invalid file name: cannot contain path separators or parent directory references"
      );
    }

    const doc = await prisma.userDocument.findUnique({ where: { id: documentId } });
    if (!doc) throw new NotFoundError("Document not found");

    await requireSelfOrPermission(req, doc.userId, "user", "update");
    const updated = await prisma.userDocument.update({
      where: { id: documentId },
      data: { fileName: path.basename(newName) },
    });
    return apiSuccess(res, updated);
  })
);

usersRouter.delete(
  "/documents/:documentId",
  asyncHandler(async (req, res) => {
    const documentId = String(req.params.documentId);
    const doc = await prisma.userDocument.findUnique({ where: { id: documentId } });
    if (!doc) throw new NotFoundError("Document not found");

    await requireSelfOrPermission(req, doc.userId, "user", "delete");
    const relativePath = doc.documentRelativePath.replace("/api/files/", "");
    await deleteFile(relativePath).catch((e) =>
      console.error("Failed to delete physical file:", e)
    );

    const deleted = await prisma.userDocument.delete({ where: { id: documentId } });
    return apiSuccess(res, deleted);
  })
);

// --- Admin User CRUD ---

usersRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "user", "create");
    const validated = adminCreateUserSchema.parse(req.body ?? {});

    const contactNo = validated.contactNo?.trim() || null;
    if (contactNo) {
      const existing = await prisma.user.findFirst({ where: { contactNo }, select: { id: true } });
      if (existing) {
        throw new ConflictError("Contact number is already in use by another user");
      }
    }

    const user = await prisma.user.create({
      data: {
        name: validated.name,
        email: validated.email,
        emailVerified: validated.emailVerified,
        contactNo,
        username: validated.username || null,
        status: validated.status,
        occupation: validated.occupation || null,
        address: validated.address || null,
        description: validated.description || null,
        role: stringifyRoles(validated.roles || validated.role || "user"),
      },
    });
    return apiSuccess(res, user, undefined, 201);
  })
);

usersRouter.get(
  "/:userId",
  asyncHandler(async (req, res) => {
    const userId = String(req.params.userId);
    validateUserId(userId);
    await requireSelfOrPermission(req, userId, "user", "get");

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { accounts: { select: { providerId: true } } },
    });

    if (!user) return apiSuccess(res, null);

    return apiSuccess(res, {
      ...user,
      banned: user.banned ?? false,
      banReason: user.banReason ?? null,
      roleTypes: parseRoles(user.role),
    });
  })
);

usersRouter.patch(
  "/:userId",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "update");
    const actor = session.user;
    const id = String(req.params.userId);
    validateUserId(id);

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, status: true, banned: true },
    });
    if (!targetUser) throw new NotFoundError("User not found");

    const validated = adminUpdateUserSchema.parse(req.body ?? {});
    const userRole =
      validated.roles || validated.role
        ? stringifyRoles(validated.roles || validated.role!)
        : undefined;

    const isBanning = validated.status === UserStatus.banned;
    const isSuspension = validated.status === UserStatus.suspended;
    const isDisabling = validated.status !== undefined && validated.status !== UserStatus.approved;
    const isDemotingAdmin =
      userRole !== undefined && targetUser.role.includes("admin") && !userRole.includes("admin");

    if (actor.id === id) {
      if (isDisabling) {
        throw new ForbiddenError("Cannot ban, suspend, or disable your own account");
      }
      if (isDemotingAdmin) {
        throw new ForbiddenError("Cannot remove your own administrator role");
      }
    }

    if (isDisabling || isDemotingAdmin) {
      await assertNotLastAdmin(id);
    }

    const contactNo =
      validated.contactNo !== undefined ? validated.contactNo?.trim() || null : undefined;
    if (contactNo) {
      const existingContact = await prisma.user.findFirst({
        where: { contactNo, id: { not: id } },
        select: { id: true },
      });
      if (existingContact) {
        throw new ConflictError("Contact number is already in use by another user");
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(validated.name !== undefined ? { name: validated.name } : {}),
        ...(validated.email !== undefined ? { email: validated.email } : {}),
        ...(validated.emailVerified !== undefined ? { emailVerified: validated.emailVerified } : {}),
        ...(contactNo !== undefined ? { contactNo } : {}),
        ...(validated.username !== undefined ? { username: validated.username || null } : {}),
        ...(validated.status !== undefined ? { status: validated.status } : {}),
        ...(isBanning
          ? { banned: true }
          : validated.status === UserStatus.approved
            ? { banned: false }
            : {}),
        ...(validated.occupation !== undefined ? { occupation: validated.occupation || null } : {}),
        ...(validated.address !== undefined ? { address: validated.address || null } : {}),
        ...(validated.description !== undefined
          ? { description: validated.description || null }
          : {}),
        ...(userRole !== undefined ? { role: userRole } : {}),
      },
    });

    if (isDisabling) {
      await prisma.session.deleteMany({ where: { userId: id } }).catch(() => {});
    }

    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "USER_UPDATE",
      targetId: id,
      metadata: {
        status: validated.status,
        role: userRole,
        banned: isBanning,
        suspended: isSuspension,
      },
    });

    return apiSuccess(res, user);
  })
);

usersRouter.delete(
  "/:userId",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "delete");
    const actor = session.user;
    const userId = String(req.params.userId);
    validateUserId(userId);

    if (actor.id === userId) {
      throw new ForbiddenError("Cannot delete your own account via administrative actions");
    }
    await assertNotLastAdmin(userId);

    const result = await deleteUserAndAllData(userId);
    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "USER_DELETE",
      targetId: userId,
    });
    return apiSuccess(res, result);
  })
);

usersRouter.delete(
  "/:userId/roles/:role",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "update");
    const actor = session.user;
    const userId = String(req.params.userId);
    const roleToRemove = String(req.params.role);
    validateUserId(userId);

    if (actor.id === userId && roleToRemove.toLowerCase() === "admin") {
      throw new ForbiddenError("Cannot remove your own administrator role");
    }
    if (roleToRemove.toLowerCase() === "admin") {
      await assertNotLastAdmin(userId);
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!targetUser) throw new NotFoundError("User not found");

    const updatedRoles = parseRoles(targetUser.role).filter(
      (r) => r.toLowerCase() !== roleToRemove.toLowerCase()
    );

    if (updatedRoles.length === 0) {
      await requirePermission(req, "user", "delete");
      if (actor.id === userId) {
        throw new ForbiddenError("Cannot delete your own account via administrative actions");
      }
      await assertNotLastAdmin(userId);
      await deleteUserAndAllData(userId);
      await logAudit({
        actorId: actor.id,
        actorEmail: actor.email,
        action: "USER_DELETE_LAST_ROLE",
        targetId: userId,
      });
      return apiSuccess(res, { success: true, deletedUser: true });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: updatedRoles.sort().join(",") },
    });

    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "USER_ROLE_REMOVE",
      targetId: userId,
      metadata: { roleRemoved: roleToRemove, remainingRoles: updatedRoles },
    });

    return apiSuccess(res, {
      success: true,
      deletedUser: false,
      remainingRoles: updatedRoles,
    });
  })
);

usersRouter.delete(
  "/:userId/profile-image",
  asyncHandler(async (req, res) => {
    const userId = String(req.params.userId);
    validateUserId(userId);
    await requireSelfOrPermission(req, userId, "user", "update");

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { image: true },
    });
    if (!user) return apiSuccess(res, false);

    if (user.image && !user.image.startsWith("http")) {
      const oldRelativePath = user.image.replace("/api/files/", "").split("?")[0];
      const safeUserIdPattern = userId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const avatarPattern = new RegExp(`^profile\\/${safeUserIdPattern}\\.(png|jpg|jpeg|webp)$`, "i");
      if (avatarPattern.test(oldRelativePath)) {
        await deleteFile(oldRelativePath).catch((e) =>
          console.error("Failed to delete old profile image:", e)
        );
      }
    }

    await prisma.user.update({ where: { id: userId }, data: { image: null } });
    return apiSuccess(res, true);
  })
);

usersRouter.get(
  "/:userId/documents",
  asyncHandler(async (req, res) => {
    const userId = String(req.params.userId);
    validateUserId(userId);
    await requireSelfOrPermission(req, userId, "user", "get");
    const docs = await prisma.userDocument.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return apiSuccess(res, docs);
  })
);

usersRouter.post(
  "/:userId/documents",
  uploadSingleFile,
  asyncHandler(async (req, res) => {
    const userId = String(req.params.userId);
    validateUserId(userId);
    const session = await requireSelfOrPermission(req, userId, "user", "update");

    const targetUser = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!targetUser) throw new NotFoundError("Target user not found");

    const file = req.file;
    const documentType = String(req.body?.documentType || "");
    if (!file) throw new ValidationError("No file uploaded");
    if (file.size <= 0 || file.size > FILE_UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES) {
      throw new ValidationError("File size exceeds the maximum allowed limit (10MB)");
    }

    const validDocumentTypes = new Set<string>(Object.values(UserDocumentType));
    if (!validDocumentTypes.has(documentType)) {
      throw new ValidationError("Invalid document type");
    }

    const existingDocCount = await prisma.userDocument.count({ where: { userId } });
    if (existingDocCount >= 20) {
      throw new ValidationError("Maximum document upload limit reached (20 documents)");
    }

    const rawExt = (file.originalname.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_DOCUMENT_EXTENSIONS.has(rawExt)) {
      throw new ValidationError(
        "Invalid document type. Permitted formats: PDF, PNG, JPG, JPEG, WEBP"
      );
    }

    if (!validateMagicBytes(file.buffer, rawExt)) {
      throw new ValidationError(
        "Invalid document content: file signature does not match declared extension"
      );
    }

    const ext = `.${rawExt}`;
    const uniqueName = `${Date.now()}_${crypto.randomUUID()}${ext}`;
    const destinationDir = `document/${path.basename(userId)}`;
    const relativePath = await uploadFileBuffer(
      file.buffer,
      file.originalname,
      destinationDir,
      uniqueName
    );

    try {
      const doc = await prisma.userDocument.create({
        data: {
          userId,
          fileName: path.basename(file.originalname),
          extension: ext,
          documentRelativePath: relativePath,
          documentType: documentType as UserDocumentType,
          createdBy: session.user.id,
        },
      });
      return apiSuccess(res, doc, undefined, 201);
    } catch (dbError) {
      await deleteFile(relativePath).catch(() => {});
      throw dbError;
    }
  })
);
