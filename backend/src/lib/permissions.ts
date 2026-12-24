import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";

export const statement = {
  ...defaultStatements,
  storage: ["read", "write", "delete", "move"],
  config: ["read", "update"],
} as const;

export type Statement = typeof statement;
export type ResourceStatement = typeof statement;
export type PermissionsStatement = typeof statement;
export type Resource = keyof PermissionsStatement;
export const ac = createAccessControl(statement);

export const userRole = ac.newRole({
  user: [],
  session: [],
});

export const moderatorRole = ac.newRole({
  user: ["get", "list"],
  session: ["list", "revoke"],
  storage: ["read"],
});

export const adminRole = ac.newRole({
  ...defaultStatements,
  config: ["read", "update"],
  storage: ["read", "write", "delete", "move"],
});

export const roles = {
  user: userRole,
  moderator: moderatorRole,
  admin: adminRole,
};

export type RoleName = keyof typeof roles;

export const ROLES = {
  ADMIN: "admin",
  MODERATOR: "moderator",
  USER: "user",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
export const ALL_ROLES: Role[] = [ROLES.ADMIN, ROLES.MODERATOR, ROLES.USER];

export function parseRoles(roleString?: string | null): Role[] {
  if (!roleString || typeof roleString !== "string") {
    return [ROLES.USER];
  }

  const parsed = roleString
    .split(",")
    .map((r) => r.trim().toLowerCase())
    .filter((r): r is Role => ALL_ROLES.includes(r as Role))
    .sort();

  return parsed.length > 0 ? Array.from(new Set(parsed)) : [ROLES.USER];
}

export function stringifyRoles(rolesInput: (Role | string)[] | string): string {
  if (Array.isArray(rolesInput)) {
    const validRoles = rolesInput
      .map((r) => r.trim().toLowerCase())
      .filter((r): r is Role => ALL_ROLES.includes(r as Role))
      .sort();
    const unique = Array.from(new Set(validRoles));
    return unique.length > 0 ? unique.join(",") : ROLES.USER;
  }

  return parseRoles(rolesInput).join(",");
}

export function hasRole(roleString: string | null | undefined, targetRole: Role | string): boolean {
  return (parseRoles(roleString) as string[]).includes(targetRole.toLowerCase());
}

export function hasAnyRole(
  roleString: string | null | undefined,
  targetRoles: (Role | string)[]
): boolean {
  const currentRoles = parseRoles(roleString);
  const normalizedTargets = targetRoles.map((t) => t.toLowerCase());
  return (currentRoles as string[]).some((r) => normalizedTargets.includes(r));
}

export function hasAllRoles(
  roleString: string | null | undefined,
  targetRoles: (Role | string)[]
): boolean {
  const currentRoles = parseRoles(roleString);
  const normalizedTargets = targetRoles.map((t) => t.toLowerCase());
  return normalizedTargets.every((t) => (currentRoles as string[]).includes(t));
}

export type PermissionCheck = Parameters<(typeof adminRole)["authorize"]>[0];

export function checkUserPermission(
  roleString: string | null | undefined,
  permissions: PermissionCheck
): boolean {
  const currentRoles = parseRoles(roleString);
  for (const r of currentRoles) {
    const roleDef = (roles as Record<string, any>)[r];
    if (roleDef && roleDef.authorize(permissions).success) {
      return true;
    }
  }
  return false;
}
