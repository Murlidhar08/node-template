import { Router } from "express";
import { prisma } from "../lib/prisma";
import { getLocalPackageVersion } from "../lib/app-updater";
import { apiError, apiSuccess } from "../utils/api-response";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiSuccess(res, {
      status: "healthy",
      message: "Server is healthy",
      version: getLocalPackageVersion(),
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Health Check Failed]:", error);
    return apiError(res, error, 500);
  }
});
