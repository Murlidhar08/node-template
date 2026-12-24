import { Router } from "express";
import { z } from "zod";
import { Currency, ThemeMode } from "../generated/prisma/enums";
import { auth, getWebHeaders } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { requireActiveSession } from "../middleware/auth.middleware";
import { apiSuccess } from "../utils/api-response";
import { asyncHandler } from "../utils/helpers";

export const settingsRouter = Router();

const userSettingsSchema = z.object({
  dateFormat: z.string().optional(),
  timeFormat: z.string().optional(),
  language: z.string().optional(),
  theme: z.nativeEnum(ThemeMode).optional(),
  currency: z.nativeEnum(Currency).optional(),
  locale: z.string().optional(),
  debug: z.boolean().optional(),
});

settingsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const session = await requireActiveSession(req);
    const settings = await prisma.userSettings.findUnique({
      where: { userId: session.user.id },
    });
    return apiSuccess(res, settings);
  })
);

settingsRouter.put(
  "/",
  asyncHandler(async (req, res) => {
    const session = await requireActiveSession(req);
    const data = userSettingsSchema.parse(req.body ?? {});
    const userId = session.user.id;

    const result = await prisma.userSettings.upsert({
      where: { userId },
      create: {
        userId,
        dateFormat: data.dateFormat ?? "dd MMM, yyyy",
        timeFormat: data.timeFormat ?? "hh:mm a",
        language: data.language ?? "en",
        theme: data.theme ?? ThemeMode.LIGHT,
        currency: data.currency ?? Currency.INR,
        locale: data.locale ?? "en-IN",
        debug: data.debug ?? false,
      },
      update: {
        ...(data.dateFormat !== undefined ? { dateFormat: data.dateFormat } : {}),
        ...(data.timeFormat !== undefined ? { timeFormat: data.timeFormat } : {}),
        ...(data.language !== undefined ? { language: data.language } : {}),
        ...(data.theme !== undefined ? { theme: data.theme } : {}),
        ...(data.currency !== undefined ? { currency: data.currency } : {}),
        ...(data.locale !== undefined ? { locale: data.locale } : {}),
        ...(data.debug !== undefined ? { debug: data.debug } : {}),
      },
    });

    return apiSuccess(res, result);
  })
);

settingsRouter.get(
  "/accounts",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const accounts = await auth.api.listUserAccounts({
      headers: getWebHeaders(req),
    });
    return apiSuccess(res, accounts);
  })
);

settingsRouter.get(
  "/sessions",
  asyncHandler(async (req, res) => {
    await requireActiveSession(req);
    const sessions = await auth.api.listSessions({
      headers: getWebHeaders(req),
    });
    return apiSuccess(res, sessions);
  })
);
