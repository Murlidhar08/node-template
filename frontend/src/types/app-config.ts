import { UpdateSource } from "./enums";

export { UpdateSource };

export const APP_CONFIG_KEYS = {
  EMAIL_FROM: "email_from",
  SMTP_HOST: "smtp_host",
  SMTP_PORT: "smtp_port",
  SMTP_USER: "smtp_user",
  SMTP_PASS: "smtp_pass",
  SMTP_SECURE: "smtp_secure",
  UPDATE_FROM: "update_from",
} as const;

export type AppConfigKey = (typeof APP_CONFIG_KEYS)[keyof typeof APP_CONFIG_KEYS];

export const UPDATE_SOURCE_OPTIONS: Array<{ value: UpdateSource; label: string }> = [
  { value: UpdateSource.DOCKER_HUB, label: "Docker Hub" },
  { value: UpdateSource.GITHUB_PACKAGE_JSON, label: "GitHub (package.json)" },
];

export interface AppConfigEntry {
  id: string;
  value: string | null;
}

export interface AppConfigData {
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUser: string | null;
  smtpPass: string | null;
  smtpSecure: boolean;
  fromEmail: string | null;
  updateFrom: UpdateSource;
}

export interface AdminAppConfigData extends AppConfigData {
  entries: AppConfigEntry[];
}
