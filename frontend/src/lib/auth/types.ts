import type { ReactNode } from "react";
import type { statement } from "./permissions";
import type { Currency, ThemeMode, UserStatus } from "@/types/enums";

export type PermissionsStatement = typeof statement;
export type Resource = keyof PermissionsStatement;

export interface PermissionGateProps<R extends Resource> {
  resource: R;
  action: PermissionsStatement[R][number];
  children: ReactNode;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
}

export interface ClientUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  role: string;
  roles?: string[];
  status: UserStatus;
  banned?: boolean;
  banReason?: string | null;
  twoFactorEnabled?: boolean;
  contactNo?: string | null;
  address?: string | null;
  username?: string | null;
  displayUsername?: string | null;
}

export interface ClientSessionData {
  session: {
    id: string;
    token: string;
    userId: string;
    expiresAt: Date | string;
    createdAt: Date | string;
    updatedAt: Date | string;
    ipAddress?: string | null;
    userAgent?: string | null;
    impersonatedBy?: string | null;
    userSettings: {
      currency: Currency;
      locale: string;
      dateFormat: string;
      timeFormat: string;
      language: string;
      theme: ThemeMode;
      debug: boolean;
    };
  };
  user: ClientUser;
}
