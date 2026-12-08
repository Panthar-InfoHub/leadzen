# LeadZen — Security Audit

**Project:** LeadZen (`leadzen`)  
**Branch:** `feature/better-auth-neon`  
**Auth Stack:** Better Auth `1.7.30` + Google OAuth 2.0 + Neon PostgreSQL (`pg` `8.23.1`)  

---

## 1. Security Controls Verified

| Control | Implementation | Observed Verification Result |
| :--- | :--- | :--- |
| **Google-only OAuth** | `emailAndPassword: { enabled: false }`, `socialProviders: { google }` in `lib/auth.ts` | `POST /api/auth/sign-in/email` returns HTTP `400`; `POST /api/auth/sign-in/social` returns `accounts.google.com` URL with `state` & `code_challenge` (PKCE). |
| **Environment Validation** | `lib/db.ts` & `lib/auth.ts` validate `DATABASE_URL`, `BETTER_AUTH_SECRET` (≥32 chars), `BETTER_AUTH_URL` (`http:`/`https:`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Tested via isolated `node --test` (`tests/env-security.test.ts`): all missing/short/invalid configs throw explicitly without fallback secrets or in-memory DBs. |
| **Trusted Origins & CSRF** | `trustedOrigins: [baseUrl.origin]` in `lib/auth.ts` | `POST /api/auth/sign-in/social` with untrusted `Origin` + cookie returns `403 INVALID_ORIGIN`; external `callbackURL` returns `403 INVALID_CALLBACK_URL`. |
| **Open-Redirect Protection** | `getSafeCallbackUrl()` in `lib/safe-redirect.ts` used in `proxy.ts`, `app/login/page.tsx`, `components/auth/google-sign-in-button.tsx` | Tested via `tests/safe-redirect.test.ts`: rejects `https://...`, `//...`, `/\...`, `javascript:...`, and CRLF characters. |
| **Dashboard Route Protection** | Two-layer defense: `proxy.ts` (`getSessionCookie` → `307` on missing cookie) + `app/dashboard/page.tsx` (`auth.api.getSession({ headers: await headers() })`) | Verified via `next start`: absent cookie returns `307` → `/login?callbackUrl=%2Fdashboard`; forged cookie passes proxy and is rejected by `getServerSession()` (0 user fields leaked). |
| **Client/Server Isolation** | `typeof window !== "undefined"` guards in `lib/db.ts` and `lib/auth.ts` | `grep` confirms zero client components import `lib/db`, `lib/auth`, `lib/session`, or `pg`. |
| **Error Boundary Redaction** | `app/error.tsx`, `app/global-error.tsx` | Logs only opaque `error.digest`; never displays stack traces, SQL errors, or env values to users. |
| **Dependency Vulnerabilities** | `npm audit --json` | `0` vulnerabilities across 646 dependencies (`60` production). |
| **Search Engine Privacy** | `app/robots.ts`, `robots: { index: false, follow: false }` on `/login` & `/dashboard` | Verified `Disallow: /dashboard`, `/login`, `/api/` in `/robots.txt` and `<meta name="robots" content="noindex, nofollow">` in HTML. |

---

## 2. Database & TLS Notes (`F-14`)

- **Neon Pooled vs. Direct Separation:** Runtime queries use `DATABASE_URL` (pooled `-pooler` host, `max: 5`, `idleTimeoutMillis: 10000`, `connectionTimeoutMillis: 10000`). Schema migrations (`scripts/migrate-auth.mjs`) temporarily override `DATABASE_URL` with `DATABASE_URL_UNPOOLED` for CLI DDL operations only.
- **`pg-connection-string` SSL Warning (`F-14`):** `pg` logs a warning that `sslmode=require` is currently treated as an alias for `verify-full` and will adopt standard libpq semantics in `pg` v9 / `pg-connection-string` v3. TLS encryption remains active (`?sslmode=require`); Neon connection strings in `.env` were intentionally not altered.

---

## 3. Pending Security / Compliance Items

- **F-02 (P1 — Pending Approval):** Privacy Policy (`/privacy`), Terms of Service (`/terms`), and a data-deletion contact mechanism are required before public production launch and Google OAuth production consent verification.
- **Live Interactive Google OAuth E2E:** Programmatic OAuth initiation, `state`/PKCE generation, callback URI formatting, and forged/absent session rejection were verified against `next start`. End-to-end Google consent-screen login with a real Google account remains pending manual browser verification.

