import type { Currency, ThemeMode, UserStatus } from "../generated/prisma/enums";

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
  createdAt: Date;
  expiresAt: Date;
}
