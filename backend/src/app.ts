import fs from "node:fs";
import path from "node:path";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { envServer, getAllowedOrigins } from "./config/env";
import { auth } from "./lib/auth";
import { csrfProtection } from "./middleware/csrf.middleware";
import { errorMiddleware } from "./middleware/error.middleware";
import { authMetaRouter } from "./routes/auth-meta.routes";
import { apiRouter } from "./routes";

export function createApp() {
  const app = express();
  const isDev = envServer.NODE_ENV !== "production";

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Security headers (OWASP / CSP)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            ...(isDev ? ["'unsafe-eval'"] : []),
            "https://challenges.cloudflare.com",
            "https://static.cloudflareinsights.com",
          ],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "https://lh3.googleusercontent.com",
            "https://cdn.discordapp.com",
          ],
          connectSrc: [
            "'self'",
            ...(isDev ? ["ws:", "wss:"] : []),
            "https://challenges.cloudflare.com",
            "https://cloudflareinsights.com",
          ],
          frameSrc: ["'self'", "https://challenges.cloudflare.com"],
          frameAncestors: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
        },
      },
      hsts: isDev ? false : { maxAge: 31536000, includeSubDomains: true },
    })
  );

  // CORS with credentials for Vite frontend / split deployments
  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        if (isDev && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
      },
      credentials: true,
    })
  );

  // CSRF Origin/Referer validation on mutating /api requests
  app.use(csrfProtection);

  // Custom auth/setup JSON endpoints MUST be mounted before Better Auth catch-all
  app.use("/api/auth/confirm-delete-account", express.json({ limit: "1mb" }));
  app.use("/api/setup", express.json({ limit: "1mb" }));
  app.use("/api", authMetaRouter);

  // Better Auth handler (raw body — mount BEFORE global express.json())
  app.all("/api/auth/*splat", toNodeHandler(auth));

  // JSON & URL-encoded body parsers for REST API routes
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // REST API routes
  app.use("/api", apiRouter);

  // Unknown API route 404
  app.use("/api", (_req, res) => {
    res.status(404).json({
      success: false,
      error: { message: "API endpoint not found", code: "NOT_FOUND" },
    });
  });

  // Serve built React SPA in production when frontend/dist is available
  const frontendDistPath = path.resolve(process.cwd(), "..", "frontend", "dist");
  const frontendIndexPath = path.join(frontendDistPath, "index.html");
  if (fs.existsSync(frontendIndexPath)) {
    app.use(express.static(frontendDistPath, { maxAge: "1d", index: false }));
    app.get("/*splat", (_req, res) => {
      res.sendFile(frontendIndexPath);
    });
  }

  // Global error handler
  app.use(errorMiddleware);

  return app;
}
