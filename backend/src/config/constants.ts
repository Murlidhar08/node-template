import { Currency, ThemeMode } from "../generated/prisma/enums";

export const MAX_ACCOUNTS = 5;

export const DEFAULT_USER_SETTINGS = {
  dateFormat: "dd MMM, yyyy",
  timeFormat: "hh:mm a",
  language: "en",
  theme: ThemeMode.LIGHT,
  currency: Currency.INR,
  currencySymbol: "₹",
  locale: "en-IN",
  debug: false,
} as const;

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  [Currency.INR]: "₹",
  [Currency.USD]: "$",
  [Currency.EUR]: "€",
};

export const API_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const FILE_UPLOAD_LIMITS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  ALLOWED_DOCUMENT_TYPES: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
} as const;
