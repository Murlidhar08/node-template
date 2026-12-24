import { Router } from "express";
import { envServer } from "../config/env";
import { getPublicRuntimeConfig } from "../config/runtime";
import { getLocalPackageVersion } from "../lib/app-updater";
import { apiSuccess } from "../utils/api-response";

export const configRouter = Router();

function sendNoCacheConfig(res: any) {
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  });
  return res.json(getPublicRuntimeConfig());
}

configRouter.get("/config", (_req, res) => sendNoCacheConfig(res));
configRouter.get("/runtime-config", (_req, res) => sendNoCacheConfig(res));

configRouter.get("/config/version", (_req, res) => {
  return apiSuccess(res, { version: getLocalPackageVersion() });
});

configRouter.get("/config/oauth-providers", (_req, res) => {
  return apiSuccess(res, {
    google: !!(envServer.GOOGLE_CLIENT_ID && envServer.GOOGLE_CLIENT_SECRET),
    discord: !!(envServer.DISCORD_CLIENT_ID && envServer.DISCORD_CLIENT_SECRET),
    facebook: !!(envServer.FACEBOOK_CLIENT_ID && envServer.FACEBOOK_CLIENT_SECRET),
  });
});
