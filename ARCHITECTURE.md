# Node.js + React Application Architecture Guide

This document describes the decoupled full-stack architecture for this template: an Express 5 + Prisma 7 + Better Auth API in `backend/` and a React 19 + Vite 8 + shadcn/ui SPA in `frontend/`.

For folder-specific details, see [`backend/README.md`](backend/README.md) and [`frontend/README.md`](frontend/README.md).

---

## 1. High-Level Request Flow

```text
[React 19 SPA (frontend/)]
   ├── Better Auth Client (/api/auth/*)
   ├── TanStack Query Hooks (frontend/src/hooks/queries/*)
   └── REST API Clients (frontend/src/api/*.api.ts)
           │
           │  HTTP + HttpOnly Session Cookies (credentials: "include")
           │  Dev: Vite proxy (/api -> http://localhost:4000)
           │  Prod: Same-origin Express static serving or CORS with VITE_API_URL
           ▼
[Express 5 Server (backend/)]
   ├── Helmet (OWASP / CSP headers)
   ├── CORS (explicit origin allowlist + credentials)
   ├── CSRF Middleware (Origin/Referer check on mutating /api requests)
   ├── Custom Auth/Setup Routes (/api/setup, /api/auth/error, /api/auth/check-permission, /api/auth/confirm-delete-account)
   ├── Better Auth Node Handler (/api/auth/*splat via toNodeHandler(auth))
   ├── JSON / Multipart Middleware (express.json, multer memoryStorage)
   ├── Domain REST Routers (/api/users, /api/settings, /api/admin, /api/storage, /api/files, /api/config, /api/health, /api/image)
   └── Global Error Handler ({ success: false, error: { message, code, details } })
           │
           ▼
[PostgreSQL via Prisma 7 (@prisma/adapter-pg)] & [Local Filesystem (backend/uploads/)]
```

---

## 2. Backend Layers (`backend/src/`)

- **`config/`**: Zod-validated environment (`env.ts`), constants, repo metadata, public runtime config.
- **`lib/`**:
  - `prisma.ts` — Singleton `PrismaClient` using `@prisma/adapter-pg`.
  - `auth.ts` — Better Auth server configuration (plugins: `admin`, `twoFactor`, `passkey`, `multiSession`, `customSession`, `lastLoginMethod`, `haveIBeenPwned`, `username`, `captcha`). Uses Express cookie handling directly via `toNodeHandler` (no framework-specific cookie plugin).
  - `permissions.ts` — Centralized RBAC access control (`admin`, `moderator`, `user`).
  - `file-operations.ts` — Upload/move/rename/delete helpers with strict `UPLOAD_ROOT` boundary, symlink resolution checks, and magic-byte validation.
  - `app-config.ts`, `nodemailer.ts`, `setup.ts`, `user-cleanup.ts`, `app-updater.ts`, `audit.ts`.
- **`middleware/`**:
  - `auth.middleware.ts` — `requireValidSession`, `requireActiveSession`, `requirePermission`, `requireSelfOrPermission`, `requireRoles`, `assertNotLastAdmin`.
  - `csrf.middleware.ts` — Origin/Referer validation failing closed on mutating `/api` requests.
  - `upload.middleware.ts` — Multer memory storage capped at 10MB.
  - `error.middleware.ts` — Uniform error normalization (`AppError`, `ZodError`, Prisma `P2002`, `MulterError`).
- **`routes/`**:
  - `/api/health` — Database ping & server status.
  - `/api/config`, `/api/runtime-config`, `/api/config/version`, `/api/config/oauth-providers`.
  - `/api/setup/status`, `/api/setup`, `/api/auth/error`, `/api/auth/check-permission`, `/api/auth/confirm-delete-account`.
  - `/api/users/*` — Profile, avatar upload, documents, uniqueness checks, multi-session device accounts, admin CRUD.
  - `/api/settings/*` — User preferences, linked accounts, active sessions.
  - `/api/admin/*` — Dashboard summary, session revocation, update check/trigger, user status/delete, dynamic `app_config` CRUD, SMTP verification.
  - `/api/storage/*` — Upload root explorer (list, rename, move, delete).
  - `/api/files/*filePath` — Authenticated file streaming with `nosniff` and sandbox CSP headers.
  - `/api/image` — Dynamic SVG Open Graph banner generator.

---

## 3. Frontend Layers (`frontend/src/`)

- **`main.tsx`** — Fetches `/api/config` at startup into `window.__RUNTIME_CONFIG__` and mounts React 19.
- **`App.tsx`** — React Router 7 route definitions for public, auth, error, policy, protected app, settings, and admin sections.
- **`api/*.api.ts`** — Typed REST wrappers over `lib/api-client.ts` (all requests use `credentials: "include"` and unwrap `{ success, data, error }`).
- **`lib/auth/`** — Better Auth React client (`auth-client.ts`), RBAC permission checks (`can-client.tsx`, `permissions.ts`), cross-tab identity sync (`identity-sync.ts`), redirects, and sign-out helpers.
- **`lib/navigation.tsx`** — Thin React Router 7 helpers (`Link`, `Image`, `useRouter`, `usePathname`, `useSearchParams`).
- **`hooks/queries/`** — TanStack Query v5 hooks backed by `@/api/*` with centralized `QUERY_KEYS`.
- **`components/`** — shadcn/ui primitives (`components/ui/`), layout shells, header, navbar, tabs, policy views, and providers (including custom zero-dependency `ThemeProvider`).
- **`types/enums.ts`** — Pure TypeScript enums mirroring Prisma enums (`ThemeMode`, `UserRole`, `UserStatus`, `Currency`, `UserDocumentType`, `UpdateSource`), keeping `@prisma/client` strictly out of the browser bundle.

---

## 4. Standardized API Envelope

### Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "message": "Human readable message",
    "code": "ERROR_CODE",
    "details": null
  }
}
```

---

## 5. Build & Deployment

- **Development**: `npm run dev` runs `backend/` (`tsx watch src/index.ts` on `:4000`) and `frontend/` (`vite` on `:5173`) concurrently.
- **Production Build**: `npm run build` bundles `backend/dist/index.js` via `esbuild` and builds static assets to `frontend/dist/` via `vite build`.
- **Single-Server Production**: `npm run start` launches Express; if `frontend/dist/index.html` exists, Express serves static assets and falls back to `index.html` for client-side routes.
- **Split Deployment**: Host `frontend/dist/` on a CDN/static host with `VITE_API_URL` pointing to the backend, and add the frontend origin to `FRONTEND_URL` and `BETTER_AUTH_TRUSTED_ORIGINS`.
