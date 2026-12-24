# Backend (`backend/`)

Node.js REST API and authentication server built with **Express 5**, **TypeScript**, **Prisma 7** (`@prisma/adapter-pg` + PostgreSQL), **Better Auth**, **Helmet**, **CORS**, **Multer**, **Nodemailer**, and **Zod v4**.

---

## Tech Stack

| Category | Packages / Tools |
| :--- | :--- |
| **Runtime & Server** | Node.js >= 22 (ESM), `express` 5 |
| **Language & Build** | `typescript`, `tsx` (dev watch), `esbuild` (production bundle -> `dist/index.js`) |
| **Database & ORM** | PostgreSQL, `prisma` 7, `@prisma/client` 7, `@prisma/adapter-pg`, `pg` |
| **Authentication** | `better-auth`, `@better-auth/passkey`, `@better-auth/prisma-adapter` |
| **Security & Middleware** | `helmet`, `cors`, custom Origin/Referer CSRF middleware, database-backed rate limiting |
| **Uploads & Email** | `multer` (memoryStorage, 10MB max, magic-byte validation), `nodemailer` (dynamic DB SMTP config) |
| **Validation & Config** | `zod` v4, `dotenv` |

---

## Directory Structure

```text
backend/
├── prisma/
│   ├── schema.prisma              # Database schema (outputs Prisma Client to ../src/generated/prisma)
│   └── migrations/                # Versioned PostgreSQL migrations
├── scripts/
│   └── reset-password.js          # CLI utility to reset an admin account password & disable 2FA
├── src/
│   ├── config/
│   │   ├── constants.ts           # Pagination, upload limits, default user settings, max accounts
│   │   ├── env.ts                 # Zod-validated server env & getAllowedOrigins()
│   │   ├── repo.ts                # App metadata (APP.NAME, APP.DOCKER_IMAGE, repo/branch)
│   │   └── runtime.ts             # Public runtime config exposed at GET /api/config
│   ├── errors/
│   │   ├── app-error.ts           # AppError, UnauthorizedError, ForbiddenError, NotFoundError, ValidationError, ConflictError
│   │   ├── error-handler.ts       # Normalizes AppError, ZodError, Prisma P2002, and generic errors
│   │   └── index.ts
│   ├── generated/prisma/          # Auto-generated Prisma 7 client (gitignored; run db:generate)
│   ├── lib/
│   │   ├── app-config.ts          # Key-value app_config reader/seeder & secret-key detection
│   │   ├── app-updater.ts         # Version checks (Docker Hub or GitHub package.json) & update webhook
│   │   ├── audit.ts               # Structured JSON audit logging ([AUDIT] ...)
│   │   ├── auth.ts                # Better Auth server instance, plugins, hooks & session helpers
│   │   ├── file-operations.ts     # Path-traversal-safe upload/move/rename/delete & magic-byte checks
│   │   ├── nodemailer.ts          # Dynamic SMTP transporter & test mail sender
│   │   ├── permissions.ts         # Access control statements & roles (admin, moderator, user)
│   │   ├── prisma.ts              # Singleton PrismaClient using @prisma/adapter-pg
│   │   ├── setup.ts               # First-run SETUP_TOKEN generation, banner logging & verification
│   │   ├── smtp-validation.ts     # SSRF-safe SMTP host/port validation (blocks private/local IPs in prod)
│   │   ├── smtp.schema.ts         # Zod schema for test SMTP payload
│   │   └── user-cleanup.ts        # Deletes user physical files & cascades all DB records in a transaction
│   ├── middleware/
│   │   ├── auth.middleware.ts     # requireValidSession, requireActiveSession, requirePermission, requireSelfOrPermission, assertNotLastAdmin
│   │   ├── csrf.middleware.ts     # Origin/Referer validation on mutating /api requests
│   │   ├── error.middleware.ts    # Express error handler (handles MulterError & normalized API errors)
│   │   └── upload.middleware.ts   # Multer memoryStorage single-file upload (10MB cap)
│   ├── routes/
│   │   ├── admin.routes.ts        # /api/admin/*
│   │   ├── auth-meta.routes.ts    # /api/auth/error, /api/auth/check-permission, /api/auth/confirm-delete-account, /api/setup*
│   │   ├── config.routes.ts       # /api/config, /api/runtime-config, /api/config/version, /api/config/oauth-providers
│   │   ├── files.routes.ts        # /api/files/*filePath (authenticated streaming)
│   │   ├── health.routes.ts       # /api/health
│   │   ├── image.routes.ts        # /api/image (dynamic SVG Open Graph generator)
│   │   ├── settings.routes.ts     # /api/settings/*
│   │   ├── storage.routes.ts      # /api/storage/*
│   │   ├── users.routes.ts        # /api/users/*
│   │   └── index.ts               # Combines all REST routers under /api
│   ├── templates/                 # HTML email template builders (with HTML/URL escaping)
│   │   ├── email-delete-account.ts
│   │   ├── email-password-reseted.ts
│   │   ├── email-reset-password.ts
│   │   ├── email-test.ts
│   │   ├── email-verification.ts
│   │   └── html-escape.ts
│   ├── types/                     # Backend TypeScript interfaces
│   ├── utils/                     # apiSuccess/apiError envelopes, toSlug, asyncHandler
│   ├── app.ts                     # Express app factory, middleware ordering & SPA static serving
│   └── index.ts                   # Entrypoint: env validation, listen, setup check, graceful shutdown
├── uploads/                       # Managed local file storage (avatars & user documents; gitignored)
├── .env.example
├── package.json
├── prisma.config.ts               # Prisma 7 CLI configuration
└── tsconfig.json
```

---

## Middleware & Request Pipeline Order

Ordering in [`src/app.ts`](src/app.ts) matters for security and body parsing:

1. `app.disable("x-powered-by")` & `app.set("trust proxy", 1)`.
2. **Helmet** security headers and CSP policy (allows Cloudflare Turnstile & Google Fonts).
3. **CORS** allowing `FRONTEND_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_TRUSTED_ORIGINS` (plus `localhost`/`127.0.0.1` in development) with `credentials: true`.
4. **CSRF protection** ([`csrf.middleware.ts`](src/middleware/csrf.middleware.ts)) validating `Origin`/`Referer` on all mutating (`POST`, `PUT`, `PATCH`, `DELETE`) `/api/*` requests and failing closed if missing/invalid. Better Auth enforces its own origin checks on `/api/auth/*` (except the custom `/api/auth/confirm-delete-account` endpoint, which goes through `csrfProtection`).
5. **Custom Auth & Setup routes** (`authMetaRouter`) mounted **before** Better Auth's catch-all.
6. **Better Auth handler** at `app.all("/api/auth/*splat", toNodeHandler(auth))` mounted **before** `express.json()` so Better Auth reads the raw request body directly.
7. `express.json({ limit: "2mb" })` and `express.urlencoded({ extended: true, limit: "2mb" })`.
8. **Domain REST routers** under `/api`.
9. JSON `404` handler for unknown `/api/*` paths.
10. **Production SPA fallback**: if `../frontend/dist/index.html` exists, serves static assets and falls back to `index.html` for non-API GET routes.
11. **Global error middleware** returning the standard `{ success: false, error }` envelope.

---

## Environment Variables

Copy `.env.example` to `backend/.env`:

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `4000` | HTTP server port |
| `FRONTEND_URL` | No | `http://localhost:5173` | Frontend origin for CORS, email links, and redirects |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | **Yes** | — | Signing secret (min 16 chars; reject default placeholders in prod) |
| `BETTER_AUTH_URL` | **Yes** | — | Public base URL (use `http://localhost:5173` in dev with Vite proxy) |
| `BETTER_AUTH_TRUSTED_ORIGINS` | No | — | Comma-separated extra trusted origins (supports wildcards) |
| `TRUSTED_PROXIES` | No | — | Comma-separated extra trusted proxy IPs/CIDRs |
| `ADVANCE_PASS_CHECK` | No | `false` | Enables HaveIBeenPwned breach checking when `"true"` |
| `SETUP_TOKEN` | No | Auto-generated | Optional fixed token for `/setup` (printed in server logs if empty) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | — | Enables Google OAuth |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | No | — | Enables Discord OAuth |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | No | — | Enables Facebook OAuth |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | No | — | Enables Cloudflare Turnstile captcha on auth endpoints |
| `UPDATE_WEBHOOK_URL` | No | — | Webhook invoked by Admin "Update Application" action |
| `GITHUB_TOKEN` / `DOCKER_TOKEN` | No | — | Optional tokens for private update-check repositories |

---

## Scripts

Run from inside `backend/` (or from root using `npm --prefix backend ...`):

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs `tsx watch src/index.ts` |
| `npm run build` | Bundles `src/index.ts` into `dist/index.js` via `esbuild` (ESM, external node_modules) |
| `npm run start` | Runs `node dist/index.js` |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run db:generate` | Generates Prisma Client into `src/generated/prisma/` |
| `npm run db:push` | Pushes `prisma/schema.prisma` directly to PostgreSQL |
| `npm run db:migrate` | Creates & applies a Prisma migration in development |
| `npm run db:deploy` | Applies pending migrations in production |
| `npm run db:studio` | Launches Prisma Studio |
| `npm run auth:generate` | Generates Better Auth schema from `src/lib/auth.ts` |
| `npm run reset-password` | Resets an admin user password, verifies email, clears 2FA & revokes sessions |

---

## Database Schema (PostgreSQL / Prisma 7)

Models in [`prisma/schema.prisma`](prisma/schema.prisma):

- **Auth tables**: `User` (`user`), `Session` (`session`), `Account` (`account`), `Verification` (`verification`), `TwoFactor` (`two_factor`), `Passkey` (`passkey`), `RateLimit` (`rate_limit`).
- **App tables**: `UserSettings` (`user_settings`), `AppConfig` (`app_config` key-value store), `UserDocument` (`user_document`).
- **Enums**: `ThemeMode`, `UserRole`, `UserStatus`, `Currency`, `UserDocumentType`, `UpdateSource`.

---

## Better Auth & RBAC

[`src/lib/auth.ts`](src/lib/auth.ts) enables:
- `adminPlugin` with custom RBAC (`user`, `moderator`, `admin`) from [`src/lib/permissions.ts`](src/lib/permissions.ts) (`storage: read/write/delete/move`, `config: read/update`, plus default user/session permissions).
- `twoFactor`, `passkey`, `multiSession` (max 5 accounts), `lastLoginMethod`, `username`, `haveIBeenPwned`, `customSession` (enriches session with `impersonatedBy`, `userSettings`, `status`, `roles`, `banned`, `banReason`), and optional `captcha` (Cloudflare Turnstile).
- **Security hooks**:
  - Blocks self-updates to privileged fields (`role`, `status`, `banned`, `emailVerified`, `twoFactorEnabled`).
  - Validates self/admin profile image paths strictly to `/api/files/profile/<userId>.<ext>` or HTTPS URLs.
  - Prevents banning/suspending/demoting/deleting yourself or the last active administrator.
  - Blocks public sign-up when no admin account exists yet (only the HMAC-signed `/api/setup` call can create the first user).
  - Revokes all user sessions on password reset, ban, suspension, or revert to `pendingapproval`.
  - Cleans up physical uploaded files before deleting a user.

---

## REST API Reference

All REST endpoints (except `/api/config`, `/api/runtime-config`, `/api/image`, `/api/files/*`, and Better Auth's `/api/auth/*splat`) return:

```json
{ "success": true, "data": ... }
{ "success": false, "error": { "message": "...", "code": "...", "details": ... } }
```

### Health, Config & Image
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Pings PostgreSQL (`SELECT 1`) and returns version/status |
| `GET` | `/api/config` | Public | Public runtime config (`TURNSTILE_SITE_KEY`, `VITE_*`, `PUBLIC_*`), no-cache |
| `GET` | `/api/runtime-config` | Public | Alias of `/api/config` |
| `GET` | `/api/config/version` | Public | Current app version from `package.json` |
| `GET` | `/api/config/oauth-providers` | Public | Enabled social OAuth provider flags (`google`, `discord`, `facebook`) |
| `GET` | `/api/image` | Public | Dynamic SVG Open Graph / Twitter banner generator |

### Auth Meta & First-Run Setup
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `ALL` | `/api/auth/*splat` | Better Auth | All Better Auth endpoints (sign-in, sign-up, OAuth, 2FA, passkeys, sessions, admin) |
| `GET` | `/api/auth/error` | Public | Redirects auth errors to frontend `/error` or `/banned` |
| `GET` | `/api/auth/check-permission` | Public/Session | Checks `{ resource, action }` against the active session's RBAC permissions |
| `POST` | `/api/auth/confirm-delete-account` | Token | Confirms deletion token, removes files/data, clears cookies |
| `GET` | `/api/setup/status` | Public | Returns `{ setupRequired: boolean }` (logs token banner if required) |
| `POST` | `/api/setup` | Setup Token | Atomically creates the initial verified, approved admin account |

### Users, Documents & Multi-Session
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/me` | Active Session | Current user summary |
| `GET` | `/api/users/device-sessions` | Active Session | Raw device sessions (multi-session plugin) |
| `POST` | `/api/users/device-sessions/active` | Active Session | Switches active session by `sessionToken` |
| `DELETE` | `/api/users/device-sessions` | Active Session | Revokes a device session by `sessionToken` |
| `GET` | `/api/users/device-accounts` | Valid Session | Opaque device account list (no raw tokens; excludes impersonated sessions) |
| `POST` | `/api/users/device-accounts/switch` | Valid Session | Switches active account by opaque `sessionId` |
| `POST` | `/api/users/device-accounts/signout-current` | Valid Session | Signs out only the active account on this device |
| `DELETE` | `/api/users/device-accounts/:sessionId` | Valid Session | Revokes a specific inactive device account |
| `GET` | `/api/users/check-username` | Active Session | Checks username uniqueness |
| `GET` | `/api/users/check-contact` | Active Session | Checks contact number uniqueness |
| `POST` | `/api/users/profile-image` | Active / `user:update` | Uploads avatar (`multipart/form-data`, PNG/JPG/JPEG/WEBP, magic-byte checked) |
| `DELETE` | `/api/users/:userId/profile-image` | Self / `user:update` | Deletes profile avatar file and clears DB reference |
| `POST` | `/api/users` | `user:create` | Creates user record |
| `GET` | `/api/users/:userId` | Self / `user:get` | Retrieves user details + linked provider IDs |
| `PATCH` | `/api/users/:userId` | `user:update` | Updates user (enforces self-lockout & last-admin guards, revokes sessions on disable) |
| `DELETE` | `/api/users/:userId` | `user:delete` | Deletes user and all physical/DB data |
| `DELETE` | `/api/users/:userId/roles/:role` | `user:update` (+`delete` if last role) | Removes a role (deletes user if removing last role) |
| `GET` | `/api/users/:userId/documents` | Self / `user:get` | Lists uploaded user documents |
| `POST` | `/api/users/:userId/documents` | Self / `user:update` | Uploads document (max 20/user, PDF/PNG/JPG/JPEG/WEBP, magic-byte checked) |
| `PATCH` | `/api/users/documents/:documentId` | Self / `user:update` | Renames document metadata |
| `DELETE` | `/api/users/documents/:documentId` | Self / `user:delete` | Deletes document file and DB row |

### Settings
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/settings` | Active Session | Gets current user preferences |
| `PUT` | `/api/settings` | Active Session | Upserts current user preferences |
| `GET` | `/api/settings/accounts` | Active Session | Lists linked OAuth/credential accounts |
| `GET` | `/api/settings/sessions` | Active Session | Lists active sessions across devices |

### Admin
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | `user:list` | Aggregated user/security/storage metrics, DB latency, growth trends, recent users/sessions |
| `DELETE` | `/api/admin/sessions/:sessionId` | `session:revoke` | Force-revokes an active session |
| `GET` | `/api/admin/system-update` | `config:read` | Checks Docker Hub or GitHub `package.json` for newer version |
| `POST` | `/api/admin/system-update` | `config:update` | Calls `UPDATE_WEBHOOK_URL` |
| `GET` | `/api/admin/users` | `user:list` | Lists users excluding the actor |
| `PATCH` | `/api/admin/users/:userId/status` | `user:update` | Updates user status (enforces self/last-admin guards & revokes sessions on disable) |
| `DELETE` | `/api/admin/users/:userId` | `user:delete` | Deletes user and all data |
| `GET` | `/api/admin/app-config` | `config:read` | Returns structured config + raw entries (secrets masked as `********`) |
| `PUT` | `/api/admin/app-config` | `config:update` | Updates core SMTP & update source keys (preserves masked secrets) |
| `PUT` | `/api/admin/app-config/entries` | `config:update` | Creates or updates any `app_config` key-value entry |
| `DELETE` | `/api/admin/app-config/entries/:id` | `config:update` | Deletes custom (non-core) `app_config` key |
| `POST` | `/api/admin/app-config/test-smtp` | `config:update` | Validates SMTP host (SSRF-protected in prod) and sends a test email |

### Storage & Files
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/storage?path=` | `storage:read` | Lists directory contents within `backend/uploads/` |
| `PATCH` | `/api/storage/rename` | `storage:write` | Renames file or directory safely within its parent directory |
| `POST` | `/api/storage/move` | `storage:move` | Moves a file within `backend/uploads/` |
| `DELETE` | `/api/storage` | `storage:delete` | Deletes file or directory |
| `GET` | `/api/files/*filePath` | Active Session + owner/`storage:read` | Streams uploaded assets (`nosniff`, sandbox CSP; avatars accessible to active users, documents restricted to owner or `storage:read`; identical 404 on unauthorized/missing) |

---

## First-Time Setup & Password Reset

1. Start PostgreSQL and configure `backend/.env`.
2. Run `npm run db:generate && npm run db:push`.
3. Start the server (`npm run dev`). When the `user` table is empty, the backend prints a `SETUP_TOKEN` banner to stdout.
4. Visit `http://localhost:5173/setup` and paste the token to create the initial verified administrator.
5. If locked out later, run `npm run reset-password` (or `npm run reset-password -- "YourNewPassword"`).
