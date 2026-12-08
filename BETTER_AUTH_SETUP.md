# LeadZen — Neon PostgreSQL + Better Auth + Google OAuth Setup

This document describes the authentication architecture, database setup, environment configuration, security model, migration procedures, and verification steps for **LeadZen**.

---

## 1. Architecture

LeadZen uses **Better Auth** (`better-auth`) backed directly by **Neon PostgreSQL** via the official `pg` connection pool (`pg.Pool`), with **Google OAuth 2.0** as the sole authentication provider and email/password authentication disabled.

```text
Browser (Client Components)
  ├── components/auth/google-sign-in-button.tsx   (signIn.social -> Google OAuth)
  ├── components/auth/auth-nav-control.tsx        (useSession -> Sign in / Dashboard)
  ├── components/auth/sign-out-button.tsx         (signOut -> /login)
  └── lib/auth-client.ts                          (createAuthClient from better-auth/react)
        │
        ▼ HTTP (/api/auth/*)
Next.js App Router (Server / Node.js Runtime)
  ├── app/api/auth/[...all]/route.ts              (toNextJsHandler(auth))
  ├── app/login/page.tsx                          (Suspense + server session redirect)
  ├── app/dashboard/page.tsx                      (Suspense + server session protection)
  ├── lib/session.ts                              (getServerSession using headers())
  ├── lib/auth.ts                                 (betterAuth instance + Google OAuth)
  └── lib/db.ts                                   (singleton pg.Pool using DATABASE_URL)
        │
        ▼ TLS (sslmode=require)
Neon PostgreSQL
  ├── Pooled endpoint (DATABASE_URL)              -> Runtime app queries
  └── Direct endpoint (DATABASE_URL_UNPOOLED)     -> Better Auth CLI schema migrations
```

### Key Design Choices
- **No unnecessary ORM:** Uses Better Auth's built-in Kysely/PostgreSQL adapter directly with `pg.Pool`.
- **Next.js 16 Cache Components (`cacheComponents: true`):** Session reads via `headers()` inside `app/login/page.tsx` and `app/dashboard/page.tsx` are wrapped in `<Suspense>` boundaries so static shells prerender cleanly while session checks stream dynamically at request time.
- **No lead-form backend changes:** Existing quote and partner forms remain UI-only and are separate from authentication.

---

## 2. Database Setup & Neon Project Setup

1. Create a Neon project with:
   - A **development** branch for local testing (`http://localhost:3000`).
   - A **production** branch for your live deployment (`https://your-domain.com`).
2. From the Neon Console, copy both connection strings for the target branch:
   - **Pooled connection string** (contains `-pooler` in the hostname) → `DATABASE_URL`
   - **Direct (unpooled) connection string** (no `-pooler`) → `DATABASE_URL_UNPOOLED`

### Pooled vs. Direct Connections
| Variable | Neon Endpoint | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | Pooled (`*-pooler.*.neon.tech`) | Used by `lib/db.ts` (`pg.Pool`, `max: 5`, `idleTimeoutMillis: 10000`, `connectionTimeoutMillis: 10000` for Neon cold-starts) for all runtime application queries. |
| `DATABASE_URL_UNPOOLED` | Direct (`*.neon.tech`) | Used exclusively by schema migrations (`npm run auth:migrate`) and administrative inspection, because DDL statements and advisory locks require a direct session without PgBouncer transaction pooling. |

---

## 3. Environment Variables

Copy `.env.example` to `.env.local` (or `.env`) for local development. **Never commit `.env` or `.env.local` to Git.**

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `BETTER_AUTH_SECRET` | Server only | High-entropy secret (minimum 32 characters). Generate with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Server only | Base URL of the app (`http://localhost:3000` locally, `https://your-domain.com` in production). Used for `baseURL` and `trustedOrigins`. |
| `DATABASE_URL` | Server only | Neon **pooled** PostgreSQL connection string (`?sslmode=require`). |
| `DATABASE_URL_UNPOOLED` | CLI / Admin | Neon **direct** PostgreSQL connection string (`?sslmode=require`). |
| `GOOGLE_CLIENT_ID` | Server only | Google OAuth 2.0 Client ID. |
| `GOOGLE_CLIENT_SECRET` | Server only | Google OAuth 2.0 Client Secret. |

> **Important:** Never prefix private credentials with `NEXT_PUBLIC_`, and do not manually set `NODE_ENV` (Next.js manages it automatically).

---

## 4. Google OAuth Setup

1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Configure the **OAuth consent screen** (External or Internal, add `email`, `profile`, `openid` scopes).
3. Create an **OAuth client ID** of type **Web application**.
4. Add **Authorized JavaScript origins**:
   - Local development: `http://localhost:3000`
   - Production: `https://your-production-domain.com`
5. Add **Authorized redirect URIs**:
   - Local development: `http://localhost:3000/api/auth/callback/google`
   - Production: `https://your-production-domain.com/api/auth/callback/google`
6. Copy the generated Client ID and Client Secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

---

## 5. Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure .env.local (using .env.example as reference)
cp .env.example .env.local

# 3. Apply Better Auth schema migrations using the direct Neon connection
npm run auth:migrate -- --yes

# 4. Start the Next.js development server
npm run dev
```

Visit:
- Homepage: `http://localhost:3000`
- Login: `http://localhost:3000/login`
- Protected Dashboard: `http://localhost:3000/dashboard`

---

## 6. Database Migration Commands

Better Auth manages these four tables in Neon's `public` schema:
- `user` (`id`, `name`, `email`, `emailVerified`, `image`, `createdAt`, `updatedAt`)
- `session` (`id`, `expiresAt`, `token`, `createdAt`, `updatedAt`, `ipAddress`, `userAgent`, `userId`)
- `account` (`id`, `accountId`, `providerId`, `userId`, `accessToken`, `refreshToken`, `idToken`, `accessTokenExpiresAt`, `refreshTokenExpiresAt`, `scope`, `password`, `createdAt`, `updatedAt`)
- `verification` (`id`, `identifier`, `value`, `expiresAt`, `createdAt`, `updatedAt`)

Run migrations using the reproducible project script, which loads `.env` / `.env.local` and temporarily passes `DATABASE_URL_UNPOOLED` to `npx auth@latest migrate --config ./lib/auth.ts`:

```bash
# Interactive confirmation
npm run auth:migrate

# Non-interactive (CI / scripted)
npm run auth:migrate -- --yes
```

> **Rule:** Never run development migrations against the production `DATABASE_URL_UNPOOLED`, and never drop/truncate existing tables.

---

## 7. Production Deployment

1. Switch to your Neon **production** branch and copy its pooled `DATABASE_URL` and direct `DATABASE_URL_UNPOOLED`.
2. Run the Better Auth migration against the production `DATABASE_URL_UNPOOLED` before or during deployment.
3. Configure production environment variables in your hosting provider:
   - `BETTER_AUTH_SECRET` (new high-entropy 32+ char secret distinct from local dev)
   - `BETTER_AUTH_URL` (`https://your-production-domain.com`)
   - `DATABASE_URL` (production Neon pooled URL)
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (with production redirect URI registered in Google Cloud Console)
4. Ensure the app is served exclusively over **HTTPS** so Better Auth enforces `Secure` session cookies.

---

## 8. Security Notes

- **Google-only authentication:** `emailAndPassword.enabled` is explicitly `false`; only `socialProviders.google` is configured.
- **No insecure fallbacks:** `lib/db.ts` and `lib/auth.ts` throw immediately if required environment variables are missing or `BETTER_AUTH_SECRET` is under 32 characters.
- **Client/server isolation:** `lib/db.ts` and `lib/auth.ts` guard against browser execution and are never imported in `"use client"` modules.
- **Cookie & CSRF protections:** Better Auth defaults provide HttpOnly, SameSite=Lax cookies (`Secure` in production/HTTPS), OAuth `state` validation via the `verification` table, and `trustedOrigins` restricted to `[new URL(BETTER_AUTH_URL).origin]`.
- **Safe redirects:** `lib/safe-redirect.ts` (`getSafeCallbackUrl`) rejects external URLs, protocol-relative URLs (`//...`), and backslashes when resolving `callbackUrl`.
- **Server-side authorization:** `app/dashboard/page.tsx` validates sessions on the server via `auth.api.getSession({ headers: await headers() })` and redirects unauthenticated requests to `/login`.

---

## 9. Troubleshooting

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `Missing required environment variable: DATABASE_URL` | `.env` / `.env.local` not present or missing `DATABASE_URL` | Populate `.env.local` from `.env.example`. |
| `BETTER_AUTH_SECRET must be at least 32 characters long.` | Short or empty secret | Generate with `openssl rand -base64 32`. |
| Google `redirect_uri_mismatch` | Callback URI in Google Cloud Console doesn't match `BETTER_AUTH_URL` | Ensure `${BETTER_AUTH_URL}/api/auth/callback/google` is listed exactly in Authorized redirect URIs. |
| Migration hangs or fails on PgBouncer | Running migration against pooled `-pooler` endpoint | Always use `npm run auth:migrate`, which forces `DATABASE_URL_UNPOOLED`. |
| `Uncached data was accessed outside of <Suspense>` | Calling `getServerSession()` / `headers()` outside `<Suspense>` when `cacheComponents: true` | Keep `getServerSession()` calls inside components wrapped by `<Suspense>`. |

---

## 10. Testing Procedures

1. **Static & Build Verification:**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
2. **Database & Schema Verification:** Verify `pg.Pool` connectivity and confirm `user`, `session`, `account`, and `verification` tables exist with expected columns and indexes.
3. **Auth Route & Session Checks:**
   - `GET /api/auth/get-session` returns `null` when unauthenticated.
   - `POST /api/auth/sign-in/social` with `{"provider":"google","callbackURL":"/dashboard"}` returns a Google OAuth `accounts.google.com` redirect URL containing a signed `state` parameter.
   - Unauthenticated `GET /dashboard` redirects (`307`) to `/login`.
   - Invalid session cookie is rejected (`get-session` returns `null`, `/dashboard` redirects to `/login`).
4. **Live OAuth E2E Flow (Browser):**
   - Click **Sign in** → **Continue with Google** on `/login`.
   - Complete Google consent screen and verify redirect to `/dashboard`.
   - Confirm name, email, and Google avatar display on `/dashboard`, refresh page to verify session persistence, click **Sign out**, and verify redirect to `/login` and revoked access to `/dashboard`.

