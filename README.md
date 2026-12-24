<div align="center">
  <img src="frontend/public/images/logo/light_logo.png" width="100" height="100" alt="App Logo">
  <h1>Node.js + React Better Auth Template</h1>
  <p><b>Full-stack template featuring a decoupled Node.js (Express 5 + Prisma 7 + Better Auth) backend and React 19 (Vite + shadcn/ui + Tailwind CSS 4 + Framer Motion) frontend.</b></p>

  <p>
    <a href="#architecture-overview"><strong>Overview</strong></a> •
    <a href="frontend/README.md"><strong>Frontend Docs</strong></a> •
    <a href="backend/README.md"><strong>Backend Docs</strong></a> •
    <a href="ARCHITECTURE.md"><strong>Architecture</strong></a> •
    <a href="#local-development-setup"><strong>Quick Start</strong></a> •
    <a href="#available-scripts"><strong>Scripts</strong></a>
  </p>
</div>

---

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-FF4154?style=for-the-badge&logo=auth0&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)

---

## Architecture Overview

This repository is split into two independent TypeScript applications:

- **[`frontend/`](frontend/README.md)** — React 19 + Vite 8 + React Router 7 + Tailwind CSS 4 + shadcn/ui (`base-vega` / `@base-ui/react`) + Framer Motion + Lucide React + TanStack Query v5 + Better Auth React client.
- **[`backend/`](backend/README.md)** — Node.js + Express 5 + Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL + Better Auth (`toNodeHandler`) + Helmet + CORS + CSRF origin checks + Multer uploads + Nodemailer.

In local development, Vite proxies `/api` requests from `http://localhost:5173` to `http://localhost:4000`, keeping cookies, OAuth callbacks, and WebAuthn passkeys same-origin. In production, the Express server automatically serves `frontend/dist` or can run standalone for split deployments.

See the dedicated documentation for full details:
- **[`frontend/README.md`](frontend/README.md)** — Routes, UI system, state management, API/auth clients, runtime config, and frontend conventions.
- **[`backend/README.md`](backend/README.md)** — Full REST API reference, Prisma schema, Better Auth plugins/hooks, security middleware, and setup/reset workflows.
- **[`ARCHITECTURE.md`](ARCHITECTURE.md)** — End-to-end request flow, response envelopes, and deployment topology.

---

## Key Features

### Authentication & Security (`Better Auth`)
- **Email & Password** sign-up, sign-in, email verification, and password reset with automatic session revocation.
- **Social OAuth Providers**: Google, Discord, and Facebook.
- **Passkeys / WebAuthn** passwordless authentication (`@better-auth/passkey`).
- **Two-Factor Authentication (2FA)** with TOTP QR codes and backup recovery codes.
- **Multi-Session Account Switching** and device session management with cross-tab sync.
- **Bot Protection & Password Breach Check**: Cloudflare Turnstile + HaveIBeenPwned.
- **Hardened Express Middleware**: Helmet CSP/OWASP headers, CORS credentials allowlist, Origin/Referer CSRF verification on mutating `/api` routes, SSRF-safe SMTP validation, and path-traversal-safe file streaming/uploads with magic-byte verification.

### User Settings & Admin Panel
- **Profile Center**: Avatar upload, contact details, linked OAuth accounts, passkeys, security controls, active sessions, and tokenized account deletion.
- **Admin Dashboard**: KPI cards, growth trends, active session revocation, database latency/health check, and Docker Hub/GitHub update checks.
- **User Management**: RBAC (`admin`, `moderator`, `user`), approval/suspension/ban workflows, document vault, and admin impersonation.
- **Storage Browser & App Config**: Upload directory explorer over `backend/uploads/` and dynamic key-value `app_config` management with SMTP testing.
- **First-Time Setup Wizard**: Atomic `/setup` onboarding gated by a server-logged `SETUP_TOKEN`.

---

## Local Development Setup

### Prerequisites
- **Node.js**: v22+ (v24 recommended)
- **PostgreSQL**: local instance or Docker container

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
In `backend/.env`, set at least:
- `DATABASE_URL` (PostgreSQL connection string)
- `BETTER_AUTH_SECRET` (random secret, min 16 chars; e.g. `openssl rand -base64 32`)
- `BETTER_AUTH_URL=http://localhost:5173`
- `FRONTEND_URL=http://localhost:5173`
- `BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:5173,http://localhost:4000`

### 3. Generate Prisma Client & apply database schema
```bash
npm run db:generate
npm run db:push
```

### 4. Start both servers
```bash
npm run dev
```
- **Frontend (React + Vite)**: [http://localhost:5173](http://localhost:5173)
- **Backend (Express API)**: [http://localhost:4000](http://localhost:4000)

Visit [http://localhost:5173/setup](http://localhost:5173/setup) on first run and paste the `SETUP_TOKEN` printed in the backend terminal logs.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run install:all` | Installs dependencies for root, `backend/`, and `frontend/` |
| `npm run dev` | Starts backend (`tsx watch`) and frontend (`vite`) concurrently |
| `npm run dev:backend` | Starts only the Express API server (`:4000`) |
| `npm run dev:frontend` | Starts only the Vite React dev server (`:5173`) |
| `npm run build` | Builds `backend/dist/index.js` and `frontend/dist/` |
| `npm run build:backend` | Bundles only the backend |
| `npm run build:frontend` | Typechecks and builds only the frontend |
| `npm run start` | Runs the production Express server (serves `frontend/dist` if present) |
| `npm run typecheck` | Runs TypeScript checks for both `backend/` and `frontend/` |
| `npm run db:generate` | Generates the Prisma Client into `backend/src/generated/prisma` |
| `npm run db:push` | Pushes Prisma schema changes to PostgreSQL |
| `npm run db:migrate` | Creates and applies a Prisma migration in development |
| `npm run db:deploy` | Applies pending Prisma migrations in production |
| `npm run db:studio` | Opens Prisma Studio |
| `npm run auth:generate` | Generates Better Auth schema from `backend/src/lib/auth.ts` |
| `npm run reset-password` | Resets an admin user password via `backend/scripts/reset-password.js` |

---

## Directory Structure

```text
├── backend/                  # Node.js + Express 5 + Prisma 7 + Better Auth
│   ├── prisma/               # schema.prisma and migrations/
│   ├── scripts/              # reset-password.js
│   ├── src/
│   │   ├── config/           # env, constants, repo, runtime config
│   │   ├── errors/           # AppError hierarchy & error normalizer
│   │   ├── lib/              # prisma, auth, permissions, mail, storage, setup
│   │   ├── middleware/       # auth/RBAC, CSRF, multer uploads, error handler
│   │   ├── routes/           # Express REST routers (/api/*)
│   │   ├── templates/        # HTML email templates
│   │   ├── types/            # Shared backend types
│   │   ├── utils/            # apiSuccess/apiError & helpers
│   │   ├── app.ts            # Express app setup & SPA fallback
│   │   └── index.ts          # Server bootstrap & graceful shutdown
│   ├── uploads/              # Managed file uploads
│   ├── prisma.config.ts
│   ├── README.md             # Detailed backend documentation
│   └── package.json
├── frontend/                 # React 19 + Vite 8 + shadcn/ui + Tailwind CSS 4
│   ├── public/               # Static images, icons, manifest.json
│   ├── src/
│   │   ├── api/              # Typed REST API client functions
│   │   ├── components/       # shadcn/ui primitives & feature components
│   │   ├── hooks/            # TanStack Query hooks & business logic hooks
│   │   ├── lib/              # Better Auth client, api-client, navigation, i18n
│   │   ├── pages/            # Route views (auth, app, admin, settings, policy, error)
│   │   ├── types/            # Pure TypeScript enums & API contracts
│   │   ├── utility/          # Formatters & helpers
│   │   ├── App.tsx           # React Router 7 route definitions
│   │   ├── index.css         # Tailwind CSS 4 tokens & styles
│   │   └── main.tsx          # React root & runtime config loader
│   ├── components.json       # shadcn/ui configuration
│   ├── vite.config.ts        # Vite config with /api dev proxy
│   ├── README.md             # Detailed frontend documentation
│   └── package.json
├── ARCHITECTURE.md           # High-level architecture & API contract guide
└── package.json              # Root runner scripts (concurrently)
```

---

## License

Licensed under the [MIT License](LICENSE).
