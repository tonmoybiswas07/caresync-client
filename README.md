# CareSync Client

Next.js (App Router) frontend for **CareSync — Next-Gen Telehealth & Specialist Care Booking**.

This package is the foundation stage of the frontend: routing, theme, shared UI primitives, providers, validation schemas, and a centralized API client that is wired to the real CareSync backend. Authentication, booking, payments, and dashboards are intentionally **not** implemented yet — there are no mock users, fake records, or placeholder credentials in this codebase.

- **Framework:** Next.js 16.5.3 (App Router, React 19, Turbopack) with Cache Components and Partial Prefetching enabled
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v4 + shadcn/ui (Base UI) + Lucide icons
- **Motion:** Framer Motion (respects `prefers-reduced-motion`)
- **Forms & validation:** React Hook Form + Zod (+ `@hookform/resolvers`)
- **Data:** Axios (single shared instance) + Sonner for toasts

> Next.js 16 has breaking changes compared to older versions. See `AGENTS.md` and the bundled docs in `node_modules/next/dist/docs/` before adding routes or layouts.

---

## Requirements

- Node.js **20.9 or newer** (developed with Node 24)
- npm
- The CareSync API server running (see the [root README](../README.md) and `server/`)

## Installation

```bash
cd client
npm install
```

## Environment configuration

Copy the example file and adjust if needed:

```bash
cp .env.example .env.local
```

| Variable                   | Required | Default                              | Description                                                            |
| -------------------------- | -------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1`       | Base URL of the CareSync API **including** the `/api/v1` prefix.       |

Notes:

- `.env.local` (and `.env`) are git-ignored. Only `.env.example` is committed.
- The configured URL must be a valid `http://` or `https://` URL. A trailing slash is stripped automatically. When the variable is unset or empty the local default is used; a malformed value fails fast with a clear error during startup/build instead of silently calling the wrong host.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time — **rebuild** after changing them, and never put secrets, tokens, or credentials in them.
- The default port `5001` matches `server/.env.example` (`PORT=5001`). API routes are mounted under `/api/v1` in `server/src/routes/index.ts`.

## Scripts

Run from `client/`:

| Script              | Description                                              |
| ------------------- | -------------------------------------------------------- |
| `npm run dev`       | Start the development server at `http://localhost:3000`  |
| `npm run build`     | Production build (`.next/`)                              |
| `npm run start`     | Serve the production build                               |
| `npm run lint`      | ESLint                                                   |
| `npm run typecheck` | Generate Next.js route types and run `tsc --noEmit`      |

Root convenience scripts (`npm run dev:client`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run check`) are documented in the [root README](../README.md).

## Connecting to the backend

1. Start the API from `server/` (default `http://localhost:5001`). It must be configured with `MONGODB_URI`, `CORS_ORIGIN=http://localhost:3000`, and `JWT_ACCESS_SECRET` (see `server/.env.example`).
2. Start the client with `npm run dev` and open `http://localhost:3000`.
3. Use the **Backend connection** card on the landing page (button *Check API connection*) to call `GET /api/v1/health` through the shared API client. The check runs only on demand — it is not fired during prerender or page load.

The browser calls the API directly and must be allowed by the server's `CORS_ORIGIN` allow-list. Access control for protected endpoints is enforced by the backend; the client only stores and attaches the access token it is given.

## Folder structure

```text
client/
├── src/
│   ├── app/
│   │   ├── (public)/                 # Public route group
│   │   │   ├── layout.tsx            # Site header + footer
│   │   │   └── page.tsx              # Temporary setup / status landing page
│   │   ├── (auth)/layout.tsx         # Minimal centered layout for future auth pages
│   │   ├── (patient)/
│   │   │   ├── layout.tsx            # Role shell (patient)
│   │   │   └── patient/page.tsx      # Placeholder workspace
│   │   ├── (operator)/
│   │   │   ├── layout.tsx
│   │   │   └── operator/page.tsx     # Placeholder workspace
│   │   ├── (admin)/
│   │   │   ├── layout.tsx
│   │   │   └── admin/page.tsx        # Placeholder workspace
│   │   ├── layout.tsx                # Root layout: fonts, metadata, providers
│   │   ├── loading.tsx               # Global loading UI
│   │   ├── error.tsx                 # Route error boundary
│   │   ├── global-error.tsx          # Root error boundary
│   │   ├── not-found.tsx             # Custom 404
│   │   ├── globals.css               # Tailwind v4 theme tokens
│   │   └── icon.svg                  # Favicon
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives (button, card, badge, alert, skeleton, sonner)
│   │   ├── layout/                   # Container, site header/footer, role shell
│   │   ├── shared/                   # Logo, API status card, portal placeholder
│   │   └── feedback/                 # Spinner, empty state, error state
│   ├── config/                       # env, site metadata, next/font definitions
│   ├── constants/                    # Role metadata and route paths
│   ├── hooks/                        # useApiHealth
│   ├── lib/
│   │   ├── api/                      # Axios client, interceptors, ApiError, response guards
│   │   ├── auth/                     # In-memory token + session-expired event store
│   │   └── utils.ts                  # cn() helper
│   ├── providers/                    # AppProviders (MotionConfig, AuthProvider, Toaster)
│   ├── schemas/                      # Zod schemas mirroring backend auth validation
│   ├── services/                     # Typed API service functions (health)
│   └── types/                        # Shared API envelope and role types
├── .env.example
├── components.json                   # shadcn/ui configuration
├── next.config.ts
└── package.json
```

## API client

All requests go through the single Axios instance in `src/lib/api/client.ts`:

- `baseURL` comes from `env.apiBaseUrl` (`NEXT_PUBLIC_API_BASE_URL`), timeout 15s, JSON headers, `withCredentials: false`.
- **No automatic retries** and **no console logging** of requests, tokens, or payloads.
- **JWT hook:** the request interceptor attaches `Authorization: Bearer <token>` when an access token is present. Pass `skipAuth: true` in the request config for login/register and public probes so no token is sent and a `401` does not trigger a session-expired event.
- **Session handling:** the access token lives in memory only (`src/lib/auth/session.ts`) — it is never written to `localStorage`/`cookies` yet. On a `401` for an authenticated request, the token is cleared once and `notifySessionExpired()` fires; `AppProviders` listens and shows a Sonner toast.
- **Normalized errors:** failures reject with `ApiError` (`src/lib/api/errors.ts`) carrying `message`, `status`, `code`, `kind`, `details`, `isRetryable`, `isUnauthorized` / `isForbidden` / `isNotFound` / `isConflict` / `isValidation` / `isServer`, and `fieldErrors` for `422` responses. Statuses `401`, `403`, `404`, `409`, `422`, and `5xx`, plus timeouts, network failures, cancellations, and unexpected payloads are all mapped into this single shape.
- **Response envelope:** success responses follow `{ success: true, message, data, meta }` and are validated by guards in `src/lib/api/guards.ts` before resolving. `apiRequest<TData, TMeta>()` unwraps the envelope; `apiClient` exposes the raw Axios instance.

Example service (`src/services/health.service.ts`):

```ts
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { HealthReport } from "@/types/api";

const report = await apiRequest<HealthReport>({ url: "/health", method: "GET", skipAuth: true });
```

### Auth foundation

- `AuthProvider` (`src/providers/auth-provider.tsx`) exposes `{ isAuthenticated }` derived solely from token presence. There is no fake user object; profile loading arrives with the authentication stage.
- `src/types/auth.ts`, `src/constants/roles.ts`, and `src/schemas/auth.ts` share the backend's role names (`patient`, `operator`, `admin`) and login/register validation rules so future forms match the API.

## Role architecture

| Route group  | Paths                    | Current state                                            |
| ------------ | ------------------------ | -------------------------------------------------------- |
| `(public)`   | `/`                      | Temporary setup/status landing page                      |
| `(auth)`     | *(none yet)*             | Layout prepared for sign-in / registration               |
| `(patient)`  | `/patient`               | Placeholder workspace                                    |
| `(operator)` | `/operator`              | Placeholder workspace                                    |
| `(admin)`    | `/admin`                 | Placeholder workspace                                    |

Role-based navigation, route guards, and redirects belong to the authentication stage. Access control for data and actions always remains enforced by the backend API.

## Deployment (Vercel preparation)

The client is a standard Next.js app and can be deployed to Vercel:

1. Import the repository (if the client lives in a subfolder, set **Root Directory** to `client`).
2. Framework preset: **Next.js**. Build command `npm run build`, install command `npm install`.
3. Add the environment variable `NEXT_PUBLIC_API_BASE_URL=https://<your-api-host>/api/v1` in the project settings (Production and Preview as needed). `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing it.
4. Add the Vercel deployment origin(s) to the backend's `CORS_ORIGIN` allow-list (comma-separated, exact origins).
5. No secrets belong in this app — only the public API base URL.

This repository does not include any live deployment URLs or credentials.

## Current scope

Included:

- Route groups, role layouts, root layout, global loading/error/404 states
- Tailwind v4 theme tokens (medical teal primary, soft blue surfaces) and base shadcn/ui components
- Centralized API client with normalized errors and in-memory JWT hooks
- Providers: auth state foundation, Sonner toasts, Framer Motion reduced-motion config
- Zod schemas for login/register, React Hook Form + resolvers installed
- Landing page with setup status and an on-demand backend health check

Not included yet (planned for later stages):

- Sign-in, registration, password recovery, session refresh, and role-based route guards
- Patient, operator, and admin feature modules (appointments, profiles, verification, payments, etc.)
- Persistent token storage strategy and profile fetching
