# Frontend (`frontend/`)

React 19 Single-Page Application (SPA) built with **Vite 8**, **TypeScript**, **React Router 7**, **Tailwind CSS 4**, **shadcn/ui (`base-vega`)**, **Framer Motion**, **Lucide React**, **TanStack Query v5**, and the **Better Auth** React client.

---

## Tech Stack

| Category | Packages / Tools |
| :--- | :--- |
| **Core Framework** | `react` 19, `react-dom` 19, `typescript` |
| **Build Tool** | `vite` 8, `@vitejs/plugin-react`, `@tailwindcss/vite` |
| **Routing** | `react-router-dom` 7 |
| **Styling & UI** | `tailwindcss` 4, shadcn/ui (`base-vega` style on `@base-ui/react`), `class-variance-authority`, `clsx`, `tailwind-merge` |
| **Animations & Icons** | `framer-motion`, `lucide-react` |
| **Server State** | `@tanstack/react-query` v5, `@tanstack/react-query-devtools` (dev only) |
| **Authentication Client** | `better-auth` React client, `@better-auth/passkey` client |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` v4 |
| **Utilities & Widgets** | `date-fns`, `react-day-picker`, `react-qr-code`, `sonner`, `@marsidev/react-turnstile`, `@winkfold/avatars` |

> **Browser Isolation**: No backend libraries, Node APIs, or `@prisma/client` are imported anywhere in `frontend/`. Database enums are mirrored as pure TypeScript objects/types in [`src/types/enums.ts`](src/types/enums.ts).

---

## Directory Structure

```text
frontend/
├── public/                        # Static assets served at site root
│   ├── favicon.ico
│   ├── manifest.json              # Web app manifest (PWA metadata & icons)
│   └── images/                    # Logos, app icons, splash screens, social SVGs
├── src/
│   ├── api/                       # Typed REST API wrappers (replacing Server Actions)
│   │   ├── admin.api.ts           # Admin user list, status updates, user deletion
│   │   ├── admin-dashboard.api.ts # Metrics summary, session revocation, update check/trigger
│   │   ├── app-config.api.ts      # Dynamic app_config CRUD & SMTP test call
│   │   ├── setup.api.ts           # First-run setup, account delete confirm, permission check
│   │   ├── storage.api.ts         # Upload root explorer API calls
│   │   ├── user.api.ts            # Current user, profile image, docs, device accounts, CRUD
│   │   └── user-settings.api.ts   # Preferences, linked accounts, sessions, app version, OAuth flags
│   ├── components/
│   │   ├── auth/                  # BuildVersion, ImpersonationIndicator, Turnstile, OAuth icons
│   │   ├── header/                # Top header, breadcrumbs, mobile bottom nav
│   │   ├── layout/                # AuthCenterLayout, LayoutTransitions
│   │   ├── navbar/                # Sidebar navigation & role-aware nav items
│   │   ├── policy/                # Privacy sections & scrollable policy acceptance
│   │   ├── providers/             # AppProviders, ThemeProvider, QueryProvider, UserConfigProvider, Confirm/Prompt, Turnstile
│   │   ├── side-panel/            # Reusable master-detail responsive side panel layout
│   │   ├── tab/                   # Desktop & mobile tab navigation components
│   │   ├── theme/                 # ThemeToggle (light / dark / system with View Transition)
│   │   ├── ui/                    # shadcn/ui design system primitives (Button, Dialog, Input, etc.)
│   │   └── user/                  # ProfileAvatar, WinkfoldAvatar, document upload/card/list
│   ├── hooks/
│   │   ├── queries/               # TanStack Query hooks & centralized QUERY_KEYS factory
│   │   │   ├── keys.ts
│   │   │   ├── admin.ts
│   │   │   ├── admin-dashboard.ts
│   │   │   ├── settings.ts
│   │   │   ├── storage.ts
│   │   │   ├── user.ts
│   │   │   └── index.ts
│   │   ├── use-admin-dashboard.ts # Admin dashboard filtering & actions hook
│   │   ├── use-app-config-registry.ts
│   │   ├── use-storage-item.ts    # File/folder rename, expand, delete hook
│   │   ├── use-system-update.ts   # Update source switching & webhook trigger hook
│   │   └── use-user-management.ts # User search, filters & stats hook
│   ├── lib/
│   │   ├── api-client.ts          # Shared fetch wrapper (credentials: "include", envelope unwrapping)
│   │   ├── animations.ts          # Shared Framer Motion animation variants
│   │   ├── auth/
│   │   │   ├── auth-client.ts     # Better Auth React client (2FA, passkey, multi-session, admin, username)
│   │   │   ├── can-client.tsx     # useCan() hook and <ClientCan /> RBAC gate
│   │   │   ├── identity-sync.ts   # Cross-tab BroadcastChannel + localStorage identity sync
│   │   │   ├── o-auth-providers.ts
│   │   │   ├── permissions.ts     # Role definitions & check helpers synced with backend
│   │   │   ├── redirect.ts        # Safe callbackUrl sanitization & status-based redirects
│   │   │   ├── signout.ts         # Single-account and all-account sign-out helpers
│   │   │   └── types.ts           # ClientUser, ClientSessionData, PermissionGateProps
│   │   ├── config/                # constants.ts, env.ts, repo.ts, runtime.ts, auth-error-copy.ts
│   │   ├── constants/             # common.ts, regex-list.ts
│   │   ├── errors/                # AppError hierarchy & error message normalizer
│   │   ├── languages/             # i18n helper plus en/ and hi/ translation dictionaries
│   │   ├── navigation.tsx         # React Router 7 wrappers (Link, Image, useRouter, usePathname, useSearchParams)
│   │   └── utils/                 # cn, formatters, file URL helper, toast helper, user helpers
│   ├── pages/
│   │   ├── HomePage.tsx           # Checks setup status -> redirects to /setup or /welcome
│   │   ├── WelcomePage.tsx        # Public landing page
│   │   ├── NotFoundPage.tsx       # 404 screen
│   │   ├── auth/                  # AuthLayout, Login, Signup, Setup, TwoFactor, Forgot/Reset Password, ConfirmDeleteAccount, AuthError
│   │   ├── error/                 # Banned, Expired, PendingApproval, ServerError, Suspended, Unauthorized
│   │   ├── policy/                # PrivacyPage, TermsPage, LegalPageLayout
│   │   └── app/
│   │       ├── AppLayout.tsx      # Auth/status guard, UserConfigProvider, NavBar, AppHeader, Outlet
│   │       ├── DashboardPage.tsx  # Welcome dashboard + live Backend & Client RBAC gate tester
│   │       ├── settings/          # Hub, Profile, EditProfile, Security (Password/2FA/Passkeys), LinkAccount, Sessions, Danger
│   │       └── admin/             # AdminLayout (RBAC), Dashboard, Users, Add/Detail/Edit User, Storage, Settings (app_config & SMTP)
│   ├── types/                     # Pure TS enums (enums.ts) & API/domain interfaces
│   ├── utility/                   # Date/time, currency, user & global config helpers
│   ├── App.tsx                    # React Router 7 route table & global UI chrome
│   ├── index.css                  # Tailwind CSS 4 theme tokens, dark variant & View Transitions
│   ├── main.tsx                   # Loads runtime /api/config then mounts React root
│   └── vite-env.d.ts              # ImportMetaEnv typings
├── components.json                # shadcn/ui CLI configuration
├── index.html                     # HTML entry (Google Fonts: Nunito Sans & Geist Mono, manifest, icons)
├── package.json
├── tsconfig.json
└── vite.config.ts                 # Vite config with @ alias, Tailwind plugin & /api dev proxy
```

---

## Route Map

| Path | Area | Notes |
| :--- | :--- | :--- |
| `/` | Public | Redirects to `/setup` if no users exist, else `/welcome` |
| `/welcome` | Public | Landing & architecture overview |
| `/login`, `/signup`, `/setup`, `/two-factor` | Auth | Wrapped in `AuthLayout` (enforces setup gating + Turnstile context) |
| `/forgot-password`, `/reset-password` | Auth | Password recovery flow |
| `/confirm-delete-account`, `/error` | Auth | Tokenized account deletion & auth error display |
| `/banned`, `/suspended`, `/pending-approval`, `/expired`, `/unauthorized`, `/server-error` | Status | Account status & error screens |
| `/privacy`, `/terms` | Legal | Aliases: `/privacy-policy`, `/terms-and-services`, `/terms-of-service` |
| `/dashboard` | App (Protected) | Main dashboard & live backend/client permission gate check |
| `/settings` | App (Protected) | Settings hub |
| `/settings/profile`, `/settings/profile/edit` | App (Protected) | Profile view, avatar upload, contact details |
| `/settings/security` | App (Protected) | Password change, 2FA TOTP/backup codes, WebAuthn passkeys |
| `/settings/link-account` | App (Protected) | Link/unlink OAuth providers |
| `/settings/session-management` | App (Protected) | Active sessions & multi-session account switching |
| `/settings/danger` | App (Protected) | Self-service account deletion request |
| `/admin/dashboard` | Admin/Mod | KPI cards, growth charts, active sessions, health, updates |
| `/admin/user`, `/admin/user/add`, `/admin/user/:userId`, `/admin/user/:userId/edit` | Admin/Mod | User management, role/status modals, document vault |
| `/admin/storage` | Admin/Mod | Upload directory tree explorer (rename, preview, delete) |
| `/admin/settings` | Admin/Mod | Dynamic `app_config` editor, SMTP config & test mail |

---

## Environment Variables

Copy `.env.example` to `frontend/.env` when you need custom values (optional for local development):

```env
# Leave empty in local dev so Vite proxies /api to the backend on the same origin.
# Set to your backend origin (e.g. https://api.example.com) for split production deployments.
VITE_API_URL=

# Dev-only proxy target used by vite.config.ts for /api/* requests.
VITE_DEV_PROXY_TARGET=http://localhost:4000

# Optional fallback Cloudflare Turnstile site key (runtime /api/config takes precedence when served).
VITE_TURNSTILE_SITE_KEY=
```

### Runtime Configuration

Before mounting React, [`src/main.tsx`](src/main.tsx) fetches `GET /api/config` and assigns the result to `window.__RUNTIME_CONFIG__`. This lets container deployments inject values such as `TURNSTILE_SITE_KEY` at startup without rebuilding the frontend bundle.

---

## Scripts

Run from inside `frontend/` (or from root using `npm --prefix frontend ...`):

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite dev server at `http://localhost:5173` with `/api` proxy |
| `npm run build` | Typechecks with `tsc --noEmit` and builds production bundle into `dist/` |
| `npm run preview` | Serves the production `dist/` build locally for inspection |
| `npm run typecheck` | Runs strict TypeScript checks without emitting files |
| `npm run lint` | Runs ESLint over `src/` (if ESLint is configured) |

---

## Key Architecture Details

### API Client & Error Handling
- [`src/lib/api-client.ts`](src/lib/api-client.ts) sends every request with `credentials: "include"` so HttpOnly session cookies travel automatically.
- It automatically unwraps the backend's `{ success: true, data }` envelope and converts `{ success: false, error }` responses into typed `AppError` instances (`statusCode`, `code`, `details`).
- Uploaded asset paths resolve through `getFileUrl()` in [`src/lib/utils/file.ts`](src/lib/utils/file.ts), automatically respecting `VITE_API_URL` in split deployments.

### Authentication & Cross-Tab Sync
- [`src/lib/auth/auth-client.ts`](src/lib/auth/auth-client.ts) configures Better Auth with `twoFactorClient`, `lastLoginMethodClient`, `adminClient` (using shared RBAC `ac` and `roles`), `passkeyClient`, `multiSessionClient`, and `usernameClient`.
- Switching accounts or signing out calls `onIdentityChange()` ([`src/lib/auth/identity-sync.ts`](src/lib/auth/identity-sync.ts)), which clears the local TanStack Query cache and notifies other open tabs via `BroadcastChannel` (with a `localStorage` fallback).

### Theme & UI System
- [`src/components/providers/theme-provider.tsx`](src/components/providers/theme-provider.tsx) provides a zero-dependency `ThemeProvider` and `useTheme()` hook supporting `light`, `dark`, and `system` modes persisted in `localStorage` (replacing `next-themes`).
- Adding new shadcn/ui components works directly from `frontend/` using the configured [`components.json`](components.json) (`npx shadcn@latest add <component>`).

### Adding a New Feature
1. Define request/response types in `src/types/` (using enums from `src/types/enums.ts`).
2. Add typed REST calls in `src/api/<feature>.api.ts` using `api` from `@/lib/api-client`.
3. Add query keys to `src/hooks/queries/keys.ts` and TanStack Query hooks in `src/hooks/queries/<feature>.ts`.
4. Extract filtering/form/mutation logic into a custom hook under `src/hooks/`.
5. Create the page view in `src/pages/` and register its `<Route>` in [`src/App.tsx`](src/App.tsx).

---

## Development & Deployment Notes

- **Local Development**: Vite listens on `http://localhost:5173` and proxies `/api/*` to `http://localhost:4000` with `changeOrigin: false`, keeping cookies, OAuth redirects, and WebAuthn passkeys same-origin.
- **Same-Origin Production**: Build `frontend/dist/` (`npm run build`) and let the Express backend serve `frontend/dist/` automatically alongside `/api/*`.
- **Split Production**: Deploy `frontend/dist/` to any static host/CDN (Vercel, Netlify, Cloudflare Pages, Nginx) with SPA fallback rewriting all unknown paths to `index.html`. Set `VITE_API_URL` at build time and add the frontend origin to `FRONTEND_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` in the backend.
