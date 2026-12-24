import { Router } from "express";
import { z } from "zod";
import { envServer } from "../config/env";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";
import { UpdateSource, UserStatus } from "../generated/prisma/enums";
import {
  CORE_APP_CONFIG_KEYS,
  ensureInitialAppConfigRows,
  isSecretConfigKey,
  mapRowsToAppConfig,
  parseUpdateSourceConfig,
} from "../lib/app-config";
import { checkForUpdates, triggerUpdateWebhook } from "../lib/app-updater";
import { logAudit } from "../lib/audit";
import { auth, getWebHeaders } from "../lib/auth";
import { testSmtpConfig as runTestSmtpConfig } from "../lib/nodemailer";
import { prisma } from "../lib/prisma";
import { validateSmtpHost, validateSmtpPort } from "../lib/smtp-validation";
import { deleteUserAndAllData } from "../lib/user-cleanup";
import { assertNotLastAdmin, requirePermission } from "../middleware/auth.middleware";
import type {
  AdminDashboardSummary,
  GrowthDataPoint,
  RecentSession,
  RecentUser,
  SystemHealth,
} from "../types/admin-dashboard";
import { APP_CONFIG_KEYS, type AdminAppConfigData, type AppConfigEntry } from "../types/app-config";
import { apiSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/helpers";

export const adminRouter = Router();

const MASKED_SECRET = "********";

const appConfigSchema = z.object({
  smtpHost: z.string().optional().nullable(),
  smtpPort: z.number().int().optional().nullable(),
  smtpUser: z.string().optional().nullable(),
  smtpPass: z.string().optional().nullable(),
  smtpSecure: z.boolean().default(false),
  fromEmail: z.string().optional().nullable().or(z.literal("")),
  updateFrom: z.nativeEnum(UpdateSource).optional(),
});

const appConfigEntrySchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Config key is required")
    .max(100, "Config key must be at most 100 characters")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Config key can only contain letters, numbers, dots, underscores, and hyphens"
    ),
  value: z.string().nullable().optional(),
});

function preserveSecret(
  newValue: string | null | undefined,
  existingValue: string | null | undefined
): string | null {
  if (newValue === MASKED_SECRET || newValue === undefined) return existingValue ?? null;
  if (newValue === "" || newValue === null) return null;
  return newValue;
}

function normalizeStringValue(value: string | null | undefined): string | null {
  return value === undefined || value === null || value === "" ? null : value;
}

// --- Admin Dashboard ---

adminRouter.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "user", "list");

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const dbStartTime = Date.now();
    let dbStatus: "healthy" | "degraded" | "down" = "healthy";
    let dbLatencyMs = 0;

    try {
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - dbStartTime;
      if (dbLatencyMs > 500) dbStatus = "degraded";
    } catch (dbErr) {
      console.error("[Admin Dashboard] Database ping failed:", dbErr);
      dbStatus = "down";
      dbLatencyMs = Date.now() - dbStartTime;
    }

    const [
      totalUsers,
      statusGroups,
      bannedUsers,
      verifiedEmails,
      twoFactorUsers,
      passkeysCount,
      activeSessionsCount,
      totalDocuments,
      documentTypeGroups,
      newUsersThisWeek,
      newUsersThisMonth,
      newUsersPrevMonth,
      adminCount,
      moderatorCount,
      appConfigRows,
      recentUsersRaw,
      recentSessionsRaw,
      growthUsersRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({ by: ["status"], _count: { id: true } }),
      prisma.user.count({ where: { banned: true } }),
      prisma.user.count({ where: { emailVerified: true } }),
      prisma.user.count({ where: { twoFactorEnabled: true } }),
      prisma.passkey.count(),
      prisma.session.count({ where: { expiresAt: { gt: now } } }),
      prisma.userDocument.count(),
      prisma.userDocument.groupBy({ by: ["documentType"], _count: { id: true } }),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } } }),
      prisma.user.count({ where: { role: { contains: "admin" } } }),
      prisma.user.count({ where: { role: { contains: "moderator" } } }),
      prisma.appConfig.findMany(),
      prisma.user.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          role: true,
          status: true,
          banned: true,
          emailVerified: true,
          twoFactorEnabled: true,
          createdAt: true,
        },
      }),
      prisma.session.findMany({
        take: 6,
        where: { expiresAt: { gt: now } },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true, image: true, role: true } },
        },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
      }),
    ]);

    const statusMap: Record<UserStatus, number> = {
      [UserStatus.approved]: 0,
      [UserStatus.pendingapproval]: 0,
      [UserStatus.suspended]: 0,
      [UserStatus.banned]: 0,
    };
    for (const group of statusGroups) {
      if (group.status in statusMap) statusMap[group.status] = group._count.id;
    }

    const growthPercentage =
      newUsersPrevMonth === 0
        ? newUsersThisMonth > 0
          ? 100
          : 0
        : Math.round(((newUsersThisMonth - newUsersPrevMonth) / newUsersPrevMonth) * 100);

    const daily14d: GrowthDataPoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const dayStart = new Date(startOfToday.getTime() - i * 24 * 60 * 60 * 1000);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      daily14d.push({
        date: dayStart.toISOString().split("T")[0],
        label: dayStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: growthUsersRaw.filter((u) => u.createdAt >= dayStart && u.createdAt < dayEnd).length,
      });
    }

    const monthly6m: GrowthDataPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonthDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      monthly6m.push({
        date: monthDate.toISOString().slice(0, 7),
        label: monthDate.toLocaleDateString("en-US", { month: "short" }),
        count: growthUsersRaw.filter((u) => u.createdAt >= monthDate && u.createdAt < nextMonthDate)
          .length,
      });
    }

    const recentUsers: RecentUser[] = recentUsersRaw.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      role: u.role,
      status: u.status,
      banned: !!u.banned,
      emailVerified: !!u.emailVerified,
      twoFactorEnabled: !!u.twoFactorEnabled,
      createdAt: u.createdAt.toISOString(),
    }));

    const recentSessions: RecentSession[] = recentSessionsRaw.map((s) => ({
      id: s.id,
      userId: s.userId,
      userName: s.user?.name || "Unknown User",
      userEmail: s.user?.email || "",
      userImage: s.user?.image || null,
      userRole: s.user?.role || "user",
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
    }));

    const appConfig = mapRowsToAppConfig(appConfigRows);
    const systemHealth: SystemHealth = {
      database: dbStatus,
      databaseLatencyMs: dbLatencyMs,
      smtpConfigured: !!(appConfig.smtpHost && appConfig.smtpUser),
      oauthGoogleConfigured: !!(envServer.GOOGLE_CLIENT_ID && envServer.GOOGLE_CLIENT_SECRET),
      oauthDiscordConfigured: !!(envServer.DISCORD_CLIENT_ID && envServer.DISCORD_CLIENT_SECRET),
      environment: envServer.NODE_ENV || "development",
      uptimeSeconds: Math.floor(process.uptime()),
      lastChecked: now.toISOString(),
    };

    const summary: AdminDashboardSummary = {
      userMetrics: {
        totalUsers,
        activeUsers: statusMap[UserStatus.approved],
        pendingApproval: statusMap[UserStatus.pendingapproval],
        suspendedUsers: statusMap[UserStatus.suspended],
        bannedUsers,
        adminCount,
        moderatorCount,
        regularUserCount: Math.max(0, totalUsers - adminCount - moderatorCount),
        verifiedEmailsCount: verifiedEmails,
        newUsersThisWeek,
        newUsersThisMonth,
        growthPercentage,
      },
      securityMetrics: {
        activeSessionsCount,
        twoFactorUsersCount: twoFactorUsers,
        passkeyUsersCount: passkeysCount,
        twoFactorAdoptionRate: totalUsers > 0 ? Math.round((twoFactorUsers / totalUsers) * 100) : 0,
      },
      storageMetrics: {
        totalDocuments,
        documentsByType: documentTypeGroups.map((g) => ({
          type: g.documentType,
          count: g._count.id,
        })),
      },
      systemHealth,
      recentUsers,
      recentSessions,
      growthTrends: { daily14d, monthly6m },
    };

    return apiSuccess(res, summary);
  })
);

adminRouter.delete(
  "/sessions/:sessionId",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "session", "revoke");
    await prisma.session.delete({ where: { id: String(req.params.sessionId) } });
    return apiSuccess(res, { success: true });
  })
);

adminRouter.get(
  "/system-update",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "config", "read");
    const status = await checkForUpdates();
    return apiSuccess(res, status);
  })
);

adminRouter.post(
  "/system-update",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "config", "update");
    const result = await triggerUpdateWebhook();
    return apiSuccess(res, result);
  })
);

// --- Admin User Management ---

adminRouter.get(
  "/users",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "list");
    const usersList = await auth.api.listUsers({
      headers: getWebHeaders(req),
      query: { limit: 100, sortBy: "createdAt", sortDirection: "desc" },
    });

    const filteredUsers = usersList.users.filter((u: any) => u.id !== session.user.id);
    const usersWithCounts = await prisma.user.findMany({
      where: { id: { in: filteredUsers.map((u: any) => u.id) } },
      select: { id: true, contactNo: true, status: true },
    });

    const users = filteredUsers.map((u: any) => {
      const extra = usersWithCounts.find((uc) => uc.id === u.id);
      return {
        ...u,
        contactNo: extra?.contactNo,
        status: extra?.status ?? u.status,
      };
    });

    return apiSuccess(res, users);
  })
);

adminRouter.patch(
  "/users/:userId/status",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "update");
    const actor = session.user;
    const userId = String(req.params.userId);
    const { status } = z.object({ status: z.nativeEnum(UserStatus) }).parse(req.body ?? {});

    const isBanning = status === UserStatus.banned;
    const isSuspended = status === UserStatus.suspended;
    const isDisabling = status !== UserStatus.approved;

    if (isDisabling) {
      if (actor.id === userId) {
        throw new ForbiddenError("Cannot ban, suspend, or disable your own account");
      }
      await assertNotLastAdmin(userId);
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        status,
        ...(isBanning ? { banned: true } : status === UserStatus.approved ? { banned: false } : {}),
      },
    });

    if (isDisabling) {
      await prisma.session.deleteMany({ where: { userId } }).catch(() => {});
    }

    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "USER_STATUS_UPDATE",
      targetId: userId,
      metadata: { status, banned: isBanning, suspended: isSuspended },
    });

    return apiSuccess(res, { success: true });
  })
);

adminRouter.delete(
  "/users/:userId",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "user", "delete");
    const actor = session.user;
    const userId = String(req.params.userId);

    if (actor.id === userId) {
      throw new ForbiddenError("Cannot delete your own account via administrative actions");
    }
    await assertNotLastAdmin(userId);

    await deleteUserAndAllData(userId);
    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "USER_DELETE",
      targetId: userId,
    });

    return apiSuccess(res, { success: true });
  })
);

// --- Admin App Config ---

adminRouter.get(
  "/app-config",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "config", "read");
    const rows = await ensureInitialAppConfigRows();
    const config = mapRowsToAppConfig(rows);
    const entries: AppConfigEntry[] = rows.map((row) => ({
      id: row.id,
      value: isSecretConfigKey(row.id) && row.value ? MASKED_SECRET : row.value,
    }));

    const payload: AdminAppConfigData = {
      ...config,
      smtpPass: config.smtpPass ? MASKED_SECRET : null,
      entries,
    };
    return apiSuccess(res, payload);
  })
);

adminRouter.put(
  "/app-config",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "config", "update");
    const actor = session.user;
    const validated = appConfigSchema.parse(req.body ?? {});
    validateSmtpHost(validated.smtpHost, validated.smtpPort);

    const existingRows = await prisma.appConfig.findMany();
    const existingMap = new Map(existingRows.map((row) => [row.id, row]));

    const smtpPass = preserveSecret(
      validated.smtpPass,
      existingMap.get(APP_CONFIG_KEYS.SMTP_PASS)?.value
    );

    const resolvedValues: Record<string, string | null> = {
      [APP_CONFIG_KEYS.SMTP_HOST]: normalizeStringValue(validated.smtpHost),
      [APP_CONFIG_KEYS.SMTP_PORT]:
        validated.smtpPort !== undefined && validated.smtpPort !== null
          ? String(validated.smtpPort)
          : "587",
      [APP_CONFIG_KEYS.SMTP_USER]: normalizeStringValue(validated.smtpUser),
      [APP_CONFIG_KEYS.SMTP_PASS]: smtpPass,
      [APP_CONFIG_KEYS.SMTP_SECURE]: String(!!validated.smtpSecure),
      [APP_CONFIG_KEYS.EMAIL_FROM]: normalizeStringValue(validated.fromEmail),
      [APP_CONFIG_KEYS.UPDATE_FROM]:
        validated.updateFrom ??
        parseUpdateSourceConfig(
          existingMap.get(APP_CONFIG_KEYS.UPDATE_FROM)?.value,
          UpdateSource.DOCKER_HUB
        ),
    };

    await prisma.$transaction(
      Object.entries(resolvedValues).map(([id, value]) =>
        prisma.appConfig.upsert({ where: { id }, update: { value }, create: { id, value } })
      )
    );

    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "APP_CONFIG_UPDATE",
      metadata: {
        smtpHost: resolvedValues[APP_CONFIG_KEYS.SMTP_HOST],
        smtpPort: resolvedValues[APP_CONFIG_KEYS.SMTP_PORT],
        fromEmail: resolvedValues[APP_CONFIG_KEYS.EMAIL_FROM],
        updateFrom: resolvedValues[APP_CONFIG_KEYS.UPDATE_FROM],
        hasSmtpPass: !!smtpPass,
      },
    });

    return apiSuccess(res, { success: true });
  })
);

adminRouter.put(
  "/app-config/entries",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "config", "update");
    const actor = session.user;
    const validated = appConfigEntrySchema.parse(req.body ?? {});

    if (validated.id === APP_CONFIG_KEYS.SMTP_HOST) {
      validateSmtpHost(validated.value);
    } else if (validated.id === APP_CONFIG_KEYS.SMTP_PORT) {
      validateSmtpPort(validated.value);
    } else if (validated.id === APP_CONFIG_KEYS.UPDATE_FROM) {
      const parsedSource = z.nativeEnum(UpdateSource).safeParse(validated.value);
      if (!parsedSource.success) {
        throw new ValidationError(
          `Invalid update source. Allowed values: ${Object.values(UpdateSource).join(", ")}`
        );
      }
    }

    const existing = await prisma.appConfig.findUnique({ where: { id: validated.id } });
    const finalValue = isSecretConfigKey(validated.id)
      ? preserveSecret(validated.value, existing?.value)
      : normalizeStringValue(validated.value);

    await prisma.appConfig.upsert({
      where: { id: validated.id },
      update: { value: finalValue },
      create: { id: validated.id, value: finalValue },
    });

    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "APP_CONFIG_ENTRY_UPSERT",
      targetId: validated.id,
      metadata: {
        id: validated.id,
        hasValue: finalValue !== null,
        isSecret: isSecretConfigKey(validated.id),
      },
    });

    return apiSuccess(res, { success: true });
  })
);

adminRouter.delete(
  "/app-config/entries/:id",
  asyncHandler(async (req, res) => {
    const session = await requirePermission(req, "config", "update");
    const actor = session.user;
    const trimmedId = String(req.params.id).trim();

    if (!trimmedId) throw new ValidationError("Configuration key is required");
    if (CORE_APP_CONFIG_KEYS.has(trimmedId)) {
      throw new ValidationError("Core configuration keys cannot be deleted");
    }

    const existing = await prisma.appConfig.findUnique({ where: { id: trimmedId } });
    if (!existing) throw new NotFoundError(`Configuration key "${trimmedId}" was not found`);

    await prisma.appConfig.delete({ where: { id: trimmedId } });
    await logAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "APP_CONFIG_ENTRY_DELETE",
      targetId: trimmedId,
      metadata: { id: trimmedId },
    });

    return apiSuccess(res, { success: true });
  })
);

adminRouter.post(
  "/app-config/test-smtp",
  asyncHandler(async (req, res) => {
    await requirePermission(req, "config", "update");
    validateSmtpHost(req.body?.smtpHost, req.body?.smtpPort);
    const result = await runTestSmtpConfig(req.body);
    return apiSuccess(res, result);
  })
);
