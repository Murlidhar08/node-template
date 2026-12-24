export const ThemeMode = {
  AUTO: "AUTO",
  LIGHT: "LIGHT",
  DARK: "DARK",
} as const;
export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode];

export const UserRole = {
  admin: "admin",
  user: "user",
  moderator: "moderator",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserStatus = {
  pendingapproval: "pendingapproval",
  approved: "approved",
  suspended: "suspended",
  banned: "banned",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const Currency = {
  INR: "INR",
  USD: "USD",
  EUR: "EUR",
} as const;
export type Currency = (typeof Currency)[keyof typeof Currency];

export const UserDocumentType = {
  aadhar_card: "aadhar_card",
  pan_card: "pan_card",
  election_card: "election_card",
  other: "other",
} as const;
export type UserDocumentType = (typeof UserDocumentType)[keyof typeof UserDocumentType];

export const UpdateSource = {
  DOCKER_HUB: "DOCKER_HUB",
  GITHUB_PACKAGE_JSON: "GITHUB_PACKAGE_JSON",
} as const;
export type UpdateSource = (typeof UpdateSource)[keyof typeof UpdateSource];
