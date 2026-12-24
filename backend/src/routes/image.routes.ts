import { Router } from "express";
import { envServer } from "../config/env";
import { APP } from "../config/repo";
import { escapeHtml } from "../templates/html-escape";

export const imageRouter = Router();

const ACCENT_PALETTES: Record<string, { primary: string; secondary: string; text: string }> = {
  indigo: { primary: "#6366f1", secondary: "#8b5cf6", text: "#c7d2fe" },
  purple: { primary: "#a855f7", secondary: "#ec4899", text: "#e9d5ff" },
  blue: { primary: "#3b82f6", secondary: "#06b6d4", text: "#bfdbfe" },
  emerald: { primary: "#10b981", secondary: "#14b8a6", text: "#a7f3d0" },
  rose: { primary: "#f43f5e", secondary: "#fb7185", text: "#fecdd3" },
  amber: { primary: "#f59e0b", secondary: "#ea580c", text: "#fde68a" },
  cyan: { primary: "#06b6d4", secondary: "#3b82f6", text: "#a5f3fc" },
};

imageRouter.get("/", (req, res) => {
  const typeParam = String(req.query.type || req.query.preset || "").toLowerCase();
  let width = 1200;
  let height = 630;
  if (["twitter-banner", "twitter", "banner", "header", "x"].includes(typeParam)) {
    width = 1500;
    height = 500;
  } else if (["twitter-og", "twitter-square", "square"].includes(typeParam)) {
    width = 1500;
    height = 1500;
  }

  const brand = escapeHtml(
    String(req.query.brand || req.query.title || APP.NAME).trim().slice(0, 80)
  );
  const description = escapeHtml(
    String(req.query.description || req.query.desc || APP.DESCRIPTION).trim().slice(0, 180)
  );
  const badge = escapeHtml(
    String(req.query.badge || "React 19 • Express • Prisma").trim().slice(0, 50)
  );
  const theme = req.query.theme === "light" ? "light" : "dark";
  const accentParam = String(req.query.accent || "indigo").toLowerCase();
  const safeHex = /^#[0-9a-f]{3,8}$/i.test(accentParam) ? accentParam : "#6366f1";
  const accent = ACCENT_PALETTES[accentParam] || {
    primary: safeHex,
    secondary: "#8b5cf6",
    text: "#c7d2fe",
  };

  let domain = "localhost";
  try {
    domain = new URL(envServer.FRONTEND_URL).hostname;
  } catch {
    // ignore
  }
  domain = escapeHtml(String(req.query.domain || domain).trim().slice(0, 60));

  const bg = theme === "dark" ? "#08090f" : "#f8fafc";
  const card = theme === "dark" ? "#0f172a" : "#ffffff";
  const border = theme === "dark" ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.1)";
  const textPrimary = theme === "dark" ? "#ffffff" : "#0f172a";
  const textSecondary = theme === "dark" ? "#94a3b8" : "#475569";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent.primary}"/>
      <stop offset="100%" stop-color="${accent.secondary}"/>
    </linearGradient>
    <radialGradient id="glow" cx="15%" cy="15%" r="55%">
      <stop offset="0%" stop-color="${accent.primary}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="${bg}"/>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <rect x="44" y="44" width="${width - 88}" height="${height - 88}" rx="28" fill="${card}" fill-opacity="0.88" stroke="${border}" stroke-width="1.5"/>
  <rect x="96" y="96" width="54" height="54" rx="14" fill="url(#accent)"/>
  <text x="123" y="132" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${brand.charAt(0).toUpperCase()}</text>
  <text x="168" y="132" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="700" fill="${textPrimary}">${brand}</text>
  <text x="${width - 96}" y="130" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="${theme === "dark" ? accent.text : accent.primary}">${badge}</text>
  <text x="96" y="${Math.round(height * 0.52)}" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.round(Math.min(width, height) * 0.1)}" font-weight="900" fill="${textPrimary}">${brand}</text>
  <text x="96" y="${Math.round(height * 0.64)}" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.round(Math.min(width, height) * 0.042)}" fill="${textSecondary}">${description}</text>
  <line x1="96" y1="${height - 120}" x2="${width - 96}" y2="${height - 120}" stroke="${border}" stroke-width="1"/>
  <circle cx="106" cy="${height - 84}" r="6" fill="#10b981"/>
  <text x="124" y="${height - 78}" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="${textSecondary}">${domain}</text>
  <text x="${width - 96}" y="${height - 78}" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500" fill="${textSecondary}">Better Auth  •  Prisma 7  •  Tailwind 4</text>
</svg>`;

  res.set({
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    "X-Content-Type-Options": "nosniff",
  });
  return res.status(200).send(svg);
});
