import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "../errors";
import { UserStatus } from "../generated/prisma/enums";
import { getSessionFromRequest } from "../lib/auth";
import {
  checkUserPermission,
  hasAnyRole,
  type PermissionsStatement,
  type Resource,
  type Role,
} from "../lib/permissions";
import { prisma } from "../lib/prisma";

export type AppSession = NonNullable<Awaited<ReturnType<typeof getSessionFromRequest>>>;

export interface AuthenticatedRequest extends Request {
  authSession?: AppSession;
}

export async function requireValidSession(req: Request): Promise<AppSession> {
  const session = await getSessionFromRequest(req);
  if (!session?.user?.id) {
    throw new UnauthorizedError("You must be logged in to perform this action");
  }
  return session;
}

export async function requireActiveSession(req: Request): Promise<AppSession> {
  const session = await requireValidSession(req);
  const user = session.user as any;

  if (user.banned || user.status === UserStatus.banned) {
    throw new ForbiddenError("Your account has been banned. Access denied.");
  }
  if (user.status === UserStatus.suspended) {
    throw new ForbiddenError("Your account has been suspended. Access denied.");
  }
  if (user.status === UserStatus.pendingapproval) {
    throw new ForbiddenError("Your account is pending administrator approval.");
  }

  return session;
}

export async function hasRequestPermission<R extends Resource>(
  req: Request,
  resource: R,
  action: PermissionsStatement[R][number]
): Promise<boolean> {
  try {
    const session = await getSessionFromRequest(req);
    if (!session?.user) return false;
    const user = session.user as any;
    if (
      user.banned ||
      user.status === UserStatus.banned ||
      user.status === UserStatus.suspended ||
      user.status === UserStatus.pendingapproval
    ) {
      return false;
    }
    return checkUserPermission(session.user.role, { [resource]: [action] } as any);
  } catch {
    return false;
  }
}

export async function requirePermission<R extends Resource>(
  req: Request,
  resource: R,
  action: PermissionsStatement[R][number]
): Promise<AppSession> {
  const session = await requireActiveSession(req);
  const isAuthorized = checkUserPermission(session.user.role, {
    [resource]: [action],
  } as any);

  if (!isAuthorized) {
    throw new ForbiddenError("You do not have permission to perform this action");
  }

  return session;
}

export async function requireSelfOrPermission<R extends Resource>(
  req: Request,
  targetUserId: string,
  resource: R,
  action: PermissionsStatement[R][number]
): Promise<AppSession> {
  const session = await requireActiveSession(req);
  if (session.user.id === targetUserId) {
    return session;
  }

  const isAuthorized = checkUserPermission(session.user.role, {
    [resource]: [action],
  } as any);
  if (!isAuthorized) {
    throw new ForbiddenError("You do not have permission to perform this action");
  }

  return session;
}

export async function requireRoles(req: Request, allowedRoles: (Role | string)[]) {
  const session = await requireActiveSession(req);
  if (!hasAnyRole(session.user.role, allowedRoles)) {
    throw new ForbiddenError("Insufficient permissions for this operation");
  }
  return session;
}

export function guardPermission<R extends Resource>(
  resource: R,
  action: PermissionsStatement[R][number]
) {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      req.authSession = await requirePermission(req, resource, action);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export async function assertNotLastAdmin(targetUserId: string, tx?: any) {
  const db = tx || prisma;
  const target = await db.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, status: true, banned: true },
  });

  if (!target || !target.role.includes("admin")) return;

  const otherActiveAdmins = await db.user.count({
    where: {
      id: { not: targetUserId },
      role: { contains: "admin" },
      status: UserStatus.approved,
      banned: false,
    },
  });

  if (otherActiveAdmins === 0) {
    throw new ForbiddenError("Cannot remove, demote, or disable the last active administrator");
  }
}
