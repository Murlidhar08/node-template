import { Router } from "express";
import { z } from "zod";
import { envServer } from "../config/env";
import { ConflictError, ForbiddenError, ValidationError } from "../errors";
import { UserRole, UserStatus } from "../generated/prisma/enums";
import { auth, getSetupSignature } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { clearSetupToken, isSetupRequired, validateSetupToken } from "../lib/setup";
import { deleteUserAndAllData } from "../lib/user-cleanup";
import { assertNotLastAdmin, hasRequestPermission } from "../middleware/auth.middleware";
import { apiSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/helpers";
import type { Resource } from "../lib/permissions";

export const authMetaRouter = Router();

const setupSchema = z.object({
  name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  username: z
    .string()
    .min(3)
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
  setupToken: z.string().min(1, "Setup token is required"),
});

authMetaRouter.get("/auth/error", (req, res) => {
  const error = typeof req.query.error === "string" ? req.query.error : null;
  let errorUrl = new URL("/error", envServer.FRONTEND_URL);

  if (error === "banned") {
    errorUrl = new URL("/banned", envServer.FRONTEND_URL);
    errorUrl.searchParams.set("reason", "You are banned from using this service.");
  } else if (error) {
    errorUrl.searchParams.set("title", "Authentication Error");
    const formattedError = error
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
    errorUrl.searchParams.set("description", formattedError);
  }

  return res.redirect(errorUrl.toString());
});

authMetaRouter.get(
  "/auth/check-permission",
  asyncHandler(async (req, res) => {
    const resource = typeof req.query.resource === "string" ? req.query.resource : "";
    const action = typeof req.query.action === "string" ? req.query.action : "";
    if (!resource || !action) {
      throw new ValidationError("resource and action query parameters are required");
    }
    const allowed = await hasRequestPermission(req, resource as Resource, action as any);
    return apiSuccess(res, { allowed });
  })
);

authMetaRouter.get(
  "/setup/status",
  asyncHandler(async (_req, res) => {
    const required = await isSetupRequired(true);
    return apiSuccess(res, { setupRequired: required });
  })
);

authMetaRouter.post(
  "/setup",
  asyncHandler(async (req, res) => {
    const raw = req.body ?? {};
    const token = String(raw.setupToken || raw.token || "").trim();
    const validatedData = setupSchema.parse({ ...raw, setupToken: token });

    const isValidToken = await validateSetupToken(token);
    if (!isValidToken) {
      throw new ForbiddenError(
        "Invalid setup token. Please check the token printed in your server logs."
      );
    }

    const initialUserCount = await prisma.user.count();
    if (initialUserCount > 0) {
      throw new ConflictError("Setup has already been completed.");
    }

    try {
      await prisma.verification.create({
        data: {
          id: "setup_admin_claim",
          identifier: "setup_claim",
          value: "in_progress",
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      });
    } catch {
      throw new ConflictError("Setup is already in progress or completed.");
    }

    let createdUser: any = null;
    try {
      createdUser = await auth.api.signUpEmail({
        body: {
          email: validatedData.email,
          password: validatedData.password,
          name: validatedData.name,
          username: validatedData.username,
        },
        headers: new Headers({
          "x-setup-token": getSetupSignature(),
        }),
      });

      if (!createdUser?.user?.id) {
        throw new Error("Failed to create admin user");
      }

      await prisma.user.update({
        where: { id: createdUser.user.id },
        data: {
          role: UserRole.admin,
          emailVerified: true,
          status: UserStatus.approved,
        },
      });

      await prisma.verification
        .update({
          where: { id: "setup_admin_claim" },
          data: { value: "completed" },
        })
        .catch(() => {});

      await clearSetupToken();
    } catch (error) {
      if (!createdUser) {
        await prisma.verification
          .delete({ where: { id: "setup_admin_claim" } })
          .catch(() => {});
      }
      throw error;
    }

    return apiSuccess(res, { success: true }, undefined, 201);
  })
);

authMetaRouter.post(
  "/auth/confirm-delete-account",
  asyncHandler(async (req, res) => {
    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    if (!token) {
      throw new ValidationError("Invalid or missing verification token");
    }

    const verification = await prisma.verification.findFirst({
      where: {
        identifier: `delete-account-${token}`,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verification) {
      throw new ValidationError("Invalid or expired deletion token");
    }

    const userId = verification.value;
    const otherUsersCount = await prisma.user.count({
      where: { id: { not: userId } },
    });
    if (otherUsersCount > 0) {
      await assertNotLastAdmin(userId);
    }

    await deleteUserAndAllData(userId);
    await prisma.verification.delete({ where: { id: verification.id } }).catch(() => {});

    // Clear session cookies
    const cookieHeader = req.headers.cookie || "";
    const cookieNames = cookieHeader
      .split(";")
      .map((part: string) => part.split("=")[0]?.trim())
      .filter((name: string | undefined): name is string =>
        Boolean(name && (name.includes("better-auth") || name.includes("session")))
      );
    for (const name of cookieNames) {
      res.clearCookie(name, { path: "/" });
    }

    return apiSuccess(res, { success: true });
  })
);
