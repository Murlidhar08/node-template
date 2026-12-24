import { Currency, ThemeMode, UserStatus } from "./enums";

export interface UserSettingsInput {
  dateFormat?: string;
  timeFormat?: string;
  language?: string;
  theme?: ThemeMode;
  currency?: Currency;
  currencySymbol?: string;
  locale?: string;
  debug?: boolean;
}

export interface UserListItem {
  id: string;
  email: string;
  name: string;
  role?: string | null;
  roles: string[];
  status?: UserStatus | null;
  banned?: boolean | null;
  image?: string | null;
  createdAt: Date | string;
  contactNo?: string | null;
  businessCount?: number;
  transactionCount?: number;
  emailVerified?: boolean;
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  adminUsers: number;
}

export interface DeviceAccountItem {
  sessionId: string;
  userId: string;
  name: string;
  email: string;
  image?: string | null;
  status: UserStatus;
  role: string;
  isCurrent: boolean;
  isBanned: boolean;
  isSuspended: boolean;
  isPending: boolean;
  isImpersonated: boolean;
  createdAt: Date | string;
  expiresAt: Date | string;
}
