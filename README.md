# LeadZen

LeadZen is a Next.js 16 service-discovery and lead-generation web application with Google OAuth authentication powered by Better Auth and Neon PostgreSQL.

## Technology Stack

- **Framework:** Next.js 16.5.0 (App Router, Turbopack, Cache Components, Partial Prefetching)
- **UI & Styling:** React 19.3.1, TypeScript 5, Tailwind CSS 4.3.3, Base UI / shadcn (`base-nova`), Motion 15, Lucide icons, Sonner toasts
- **Authentication:** Better Auth 1.7.30 (Google OAuth 2.0 only; email/password disabled)
- **Database:** Neon PostgreSQL via `pg` (`pg.Pool`)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and configure your credentials:
   - `BETTER_AUTH_SECRET` — 32+ character random secret (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` — `http://localhost:3000` in development; your HTTPS domain in production
   - `DATABASE_URL` — Neon **pooled** PostgreSQL connection string (`?sslmode=require`)
   - `DATABASE_URL_UNPOOLED` — Neon **direct** PostgreSQL connection string (`?sslmode=require`)
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` — Google OAuth 2.0 Web Application credentials

3. Run Better Auth schema migrations (uses `DATABASE_URL_UNPOOLED`):
   ```bash
   npm run auth:migrate -- --yes
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run automated `node:test` unit and security tests
- `npm run auth:migrate` — Apply Better Auth database migrations via `DATABASE_URL_UNPOOLED`

## Google OAuth Configuration

Register the following Authorized Redirect URI in Google Cloud Console:
- Development: `http://localhost:3000/api/auth/callback/google`
- Production: `https://your-domain.com/api/auth/callback/google`

## Additional Documentation

- [BETTER_AUTH_SETUP.md](./BETTER_AUTH_SETUP.md) — Detailed Neon PostgreSQL, Google OAuth, migration, security, and deployment guide
- [PRODUCTION_READINESS_AUDIT.md](./PRODUCTION_READINESS_AUDIT.md) — Production readiness findings and baseline audit
