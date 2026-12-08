# LeadZen — Production Readiness Audit

**Project:** LeadZen (`leadzen`)  
**Branch:** `feature/better-auth-neon` (`d0dffb8`, clean working tree)  
**Stack:** Next.js 16.5.0 (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.3, Base UI / shadcn (`base-nova`), Motion 15.0.1, Better Auth 1.7.30, `pg` 8.23.1, Neon PostgreSQL  
**Total Source Files Inspected:** 59 files across `app/`, `components/`, `lib/`, `scripts/`, plus `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `components.json`, `.gitignore`, `.env.example`, `public/`, `README.md`, and `BETTER_AUTH_SETUP.md`.

---

## 1. Baseline Verification Results

| Check | Command | Status | Observed Result |
| :--- | :--- | :--- | :--- |
| Lint | `npm run lint` | **Passed** | Exit code `0`; 0 errors, 0 warnings |
| TypeScript | `npx tsc --noEmit` | **Passed** | Exit code `0` (`strict: true`) |
| Production Build | `npm run build` | **Passed** | Exit code `0`; routes: `/` (`○` Static), `/_not-found` (`○` Static), `/api/auth/[...all]` (`ƒ` Dynamic), `/dashboard` (`◐` Partial Prerender), `/login` (`◐` Partial Prerender) |
| Dependency Security | `npm audit --json` | **Passed** | `0` vulnerabilities across 647 total packages (284 prod, 297 dev, 94 optional, 23 peer) |
| Neon Schema Diff | `better-auth/db/migration` (`getMigrations`) | **Passed** | `toBeCreated: 0`, `toBeAdded: 0`, `toBeAddedIndexes: 0`, `unsafeChanges: []`, `schemaProblems: []` |
| Foreign Keys & Indexes | `information_schema` & `pg_indexes` | **Passed** | 4 tables (`user`, `session`, `account`, `verification`), 9 indexes, 2 `CASCADE` FKs (`session.userId`, `account.userId` → `user.id`) |
| Auth Security Probes | `next start` on isolated port | **Passed** | Email sign-in disabled (`400`), untrusted `Origin` with cookie rejected (`403 INVALID_ORIGIN`), untrusted `callbackURL` rejected (`403 INVALID_CALLBACK_URL`), unauthenticated `/dashboard` leaks 0 user fields (`NEXT_REDIRECT` streamed) |
| Automated Tests | — | **Missing** | No test runner or test files exist in repository |

---

## 2. Architecture & Dependency Map

```text
app/
├── layout.tsx                   [Server] Fonts (Inter, Inter_Tight), Metadata, <Toaster />
├── page.tsx                     [Server] Renders <HomePage />
├── login/page.tsx               [Server + Suspense] Server session check -> redirect or <GoogleSignInButton />
├── dashboard/page.tsx           [Server + Suspense] Server session check -> redirect or user profile + <SignOutButton />
└── api/auth/[...all]/route.ts   [Dynamic Route Handler] toNextJsHandler(auth)

components/
├── home/home-page.tsx           [Server] Wraps SiteHeader, 7 sections, SiteFooter, FloatingCta in <LeadProvider>
├── providers/lead-provider.tsx  [Client] QuoteDialog state (open, serviceId, formKey) + partnerRole scroll helper
├── auth/                        [Client] AuthNavControl, GoogleSignInButton, SignOutButton -> lib/auth-client.ts
├── layout/                      [Client/Server] SiteHeader, ServicesMenu, MobileNav, SiteFooter, FloatingCta
├── quote/                       [Client] QuoteDialog, QuoteForm (UI-only simulation)
├── sections/                    Hero*, Intro, Services*/ServiceCard, Process, Partners*/PartnerForm, Faq/FaqList, FinalCta
├── shared/                      ArrowLink, FormField, Logo/LogoBadge/LogoMark, QuoteButton, Reveal, ServiceSelect
└── ui/                          Base UI / shadcn primitives (11 components)

lib/
├── db.ts                        [Server-only] Singleton pg.Pool (DATABASE_URL, max: 5, idle: 10s, conn: 10s)
├── auth.ts                      [Server-only] betterAuth (Google OAuth only, emailAndPassword disabled, nextCookies)
├── session.ts                   [Server-only] getServerSession() via auth.api.getSession({ headers })
├── auth-client.ts               [Client] createAuthClient() exposing signIn, signOut, useSession
├── safe-redirect.ts             Same-origin relative path validator (getSafeCallbackUrl)
├── site-data.ts                 Static brand, service, process, FAQ, and consent copy
├── validation.ts                Client form field validators & US phone formatter
└── utils.ts                     Re-exports cn
```

**Client/Server Boundary Check:** `grep` confirmed zero client components import `lib/db`, `lib/auth`, `lib/session`, or `pg`.

---

## 3. Prioritized Findings

### Summary Counts
- **P0 (Critical):** 0
- **P1 (High):** 2 (`F-01`, `F-02`)
- **P2 (Medium):** 8 (`F-03` – `F-10`)
- **P3 (Low):** 4 (`F-11` – `F-14`)
- **Total Findings:** 14

---

### P1 — High Findings

#### `F-01` — Quote & Partner Forms Are UI-Only Simulations With Misleading Success Messages
- **Severity:** P1 (High)
- **Files:** `components/quote/quote-form.tsx` (lines 51–56), `components/quote/quote-dialog.tsx` (lines 32–38), `components/sections/partners/partner-form.tsx` (lines 87–95)
- **Problem:** Both `QuoteForm` and `PartnerForm` simulate submission via `window.setTimeout` (`700ms` / `800ms`) with comments `// UI only: no backend yet. Simulate a short request.` while displaying `"Request received"` / `"Thanks, we'll be in touch"` success toasts claiming a specialist or partnerships team will follow up.
- **Evidence:** Direct code inspection of `handleSubmit` in both components; no `app/api/*` lead endpoints or Server Actions exist.
- **Impact:** Users and B2B partners believe inquiries were submitted when no data was persisted or transmitted.
- **Recommended Fix (Requires Product Decision):** Either implement a validated Server Action / Route Handler + persistence/notification pipeline (separate approved schema/integration task) or update the UI copy/confirmation to honestly indicate preview/demo mode so users are not misled.
- **Verification Method:** Inspection of form handlers and E2E form submission test.

#### `F-02` — Missing Privacy Policy, Terms of Service, and Data-Deletion Mechanism
- **Severity:** P1 (High)
- **Files:** `lib/site-data.ts` (lines 140–146), `components/layout/site-footer.tsx` (lines 6–29), `app/login/page.tsx`
- **Problem:** `PARTNER_CONSENT` and FAQ #4 promise encrypted handling and state users can request data deletion at any time, yet no `/privacy`, `/terms`, or contact mechanism exists.
- **Evidence:** `find app` confirms only `/`, `/login`, `/dashboard`, and `/api/auth/[...all]`; `SiteFooter` contains no legal or contact links.
- **Impact:** Legal/compliance gap for lead generation and Google OAuth production verification.
- **Recommended Fix (Requires Product/Legal Decision):** Add approved `/privacy` and `/terms` pages (and contact email/mechanism) and link them in `SiteFooter` and `app/login/page.tsx`.
- **Verification Method:** Route existence and footer/login link verification.

---

### P2 — Medium Findings

#### `F-03` — Internal Draft Copy Exposed in Final CTA
- **Severity:** P2 (Medium)
- **File:** `components/sections/final-cta.tsx` (lines 52–55)
- **Problem:** Copy reads: *"Choose a service, answer a few relevant questions, then use the **restored quote flow** to request help."*
- **Evidence:** Directly observed in `components/sections/final-cta.tsx:53-54`.
- **Impact:** Internal development phrasing appears in customer-facing UI.
- **Recommended Fix:** Replace with production copy (e.g., *"Choose a service, share a few essentials, and request tailored local options in minutes."*).
- **Verification Method:** Visual/DOM check and lint/build.

#### `F-04` — Uncleaned `setTimeout` Timers & Missing Synchronous Re-Submit Guard in Forms
- **Severity:** P2 (Medium)
- **Files:** `components/quote/quote-form.tsx` (lines 39–57), `components/sections/partners/partner-form.tsx` (lines 75–96)
- **Problem:** `window.setTimeout` handles are never stored or cleared on unmount, and `handleSubmit` lacks a synchronous `ref` guard against rapid double-submits before React commits `submitting = true`.
- **Evidence:** Closing `QuoteDialog` within 700ms after submit leaves the timer active, firing `onSubmitted` and `toast.success` after unmount.
- **Impact:** Stale side effects / ghost toasts after dialog dismissal.
- **Recommended Fix:** Track timeout ID in a `useRef`, clear on unmount in `useEffect`, and guard submission with a `submittingRef`.
- **Verification Method:** Unit/component behavior check and code inspection.

#### `F-05` — Missing `aria-describedby` Error Wiring & Inconsistent `prefers-reduced-motion` Support
- **Severity:** P2 (Medium)
- **Files:** `components/shared/form-field.tsx` (lines 16–45), `components/quote/quote-form.tsx` (lines 61–131), `components/sections/partners/partner-form.tsx` (lines 123–193), `components/layout/floating-cta.tsx` (lines 27–42)
- **Problem:** `FormField` renders `<p id={`${id}-error`} role="alert">`, and inputs set `aria-invalid`, but inputs omit `aria-describedby`. Also, `FloatingCta` (entrance animation + `animate-ping` dot) and `PartnerForm` (`layoutId="partner-role-pill"` spring) do not use `useReducedMotion()`.
- **Evidence:** Inspected `form-field.tsx`, `quote-form.tsx`, `partner-form.tsx`, and `floating-cta.tsx`.
- **Impact:** Screen readers do not associate validation errors directly with inputs; reduced-motion preference is bypassed in two interactive components.
- **Recommended Fix:** Add `aria-describedby={errors.field ? `${id}-error` : undefined}` on form controls and apply `useReducedMotion()` in `FloatingCta` and `PartnerForm`.
- **Verification Method:** DOM attribute inspection and lint/typecheck.

#### `F-06` — Missing Application Error Boundaries & Custom Not-Found Page
- **Severity:** P2 (Medium)
- **File:** `app/` directory
- **Problem:** No `app/error.tsx`, `app/global-error.tsx`, or `app/not-found.tsx` exists.
- **Evidence:** `find app` shows only `layout.tsx`, `page.tsx`, `login/page.tsx`, `dashboard/page.tsx`, `api/auth/[...all]/route.ts`.
- **Impact:** Unhandled runtime errors (e.g., Neon DB outage on `/dashboard`) or 404 routes render generic Next.js fallback UI without LeadZen navigation or safe recovery.
- **Recommended Fix:** Add `app/error.tsx`, `app/global-error.tsx`, and `app/not-found.tsx` matching LeadZen's palette and hiding sensitive error internals.
- **Verification Method:** `next build` and 404 route HTTP check.

#### `F-07` — Missing SEO Metadata, `robots.ts`, `sitemap.ts`, and `noindex` on Auth/Dashboard Routes
- **Severity:** P2 (Medium)
- **Files:** `app/layout.tsx` (lines 17–21), `app/login/page.tsx` (lines 14–17), `app/dashboard/page.tsx` (lines 13–16)
- **Problem:** `/dashboard` and `/login` lack `robots: { index: false, follow: false }`; `app/` lacks `robots.ts` and `sitemap.ts`; `app/layout.tsx` lacks `metadataBase`, OpenGraph, and Twitter metadata.
- **Evidence:** Inspected `app/layout.tsx`, `app/login/page.tsx`, `app/dashboard/page.tsx`.
- **Impact:** Private/auth routes are not explicitly marked `noindex`, and social previews lack structured metadata.
- **Recommended Fix:** Add `robots: { index: false, follow: false }` to `/dashboard` and `/login`, add OpenGraph/Twitter/`metadataBase` to `app/layout.tsx`, and create `app/robots.ts` and `app/sitemap.ts`.
- **Verification Method:** Built HTML `<meta name="robots">` inspection and `/robots.txt`, `/sitemap.xml` HTTP checks.

#### `F-08` — `/dashboard` Returns HTTP `200` Static Shell With Streamed Redirect Under PPR
- **Severity:** P2 (Medium)
- **Files:** `app/dashboard/page.tsx` (lines 33–37, 159–169), `next.config.ts` (`cacheComponents: true`)
- **Problem:** Because `getServerSession()` sits inside `<Suspense>`, `GET /dashboard` without a session returns HTTP `200` with `<DashboardSkeleton />` in the initial response and streams `NEXT_REDIRECT` afterward. Zero user data leaks, but HTTP-only clients observe `200` instead of `307`.
- **Evidence:** Observed `GET /dashboard unauth: 200 has redirect: true` on `next start`.
- **Impact:** Non-JS clients or security scanners see `200` before client/stream redirect rather than an edge/proxy `307`.
- **Recommended Fix:** Add Next.js 16 `proxy.ts` to perform an optimistic Better Auth session-cookie check (`getSessionCookie` from `better-auth/cookies`) on `/dashboard` that issues an HTTP `307` redirect to `/login` when no cookie is present, while keeping full server-side DB session verification in `DashboardContent`.
- **Verification Method:** `curl -i http://localhost:3000/dashboard` returns `307` → `/login` when unauthenticated, while forged cookies are still rejected by `getServerSession()` in `DashboardContent`.

#### `F-09` — No Automated Test Suite Configured
- **Severity:** P2 (Medium)
- **File:** `package.json`
- **Problem:** No test script or automated tests exist for validation, safe redirects, env guards, or auth integration.
- **Evidence:** `package.json` scripts list only `dev`, `build`, `start`, `lint`, `auth:migrate`.
- **Impact:** Regressions in security/auth or validation logic are not automatically detected.
- **Recommended Fix:** Add a zero-dependency Node test suite (`node --test`) covering `lib/validation.ts`, `lib/safe-redirect.ts`, `lib/db.ts` & `lib/auth.ts` env validation, and wire `"test"` in `package.json`.
- **Verification Method:** `npm test` passes all test cases.

#### `F-10` — Oversized 1.4 MB Raster Logo Asset
- **Severity:** P2 (Medium)
- **Files:** `public/logo.png` (1.4 MB), `components/shared/logo.tsx` (lines 31–59)
- **Problem:** `public/logo.png` is `1.4 MB` for a `48px–56px` circular badge.
- **Evidence:** `du -sh public/*` confirms `1.4M public/logo.png`.
- **Impact:** Unnecessarily heavy static asset and image optimization overhead.
- **Recommended Fix:** Note for asset optimization/replacement (keep untouched unless an image compression tool is available without degrading quality; verify if `sharp` or lossless optimization is possible or document in `PERFORMANCE_AUDIT.md`).

---

### P3 — Low Findings

#### `F-11` — Dependency Hygiene (`shadcn` in `dependencies`, Unused `next-themes` in `sonner.tsx`)
- **Severity:** P3 (Low)
- **Files:** `package.json` (lines 20, 24), `components/ui/sonner.tsx` (lines 3, 8)
- **Problem:** `shadcn` (`^4.24.1`) is a CLI dev tool listed under `dependencies`; `next-themes` (`^0.4.6`) is imported by `components/ui/sonner.tsx` even though no `ThemeProvider` exists and `app/layout.tsx` passes `theme="light"`.
- **Recommended Fix:** Move `shadcn` to `devDependencies` (or document) and simplify `components/ui/sonner.tsx` to avoid unused `useTheme()` call while preserving `ToasterProps` (`theme = "light"` default).

#### `F-12` — Unused Starter SVGs in `public/`
- **Severity:** P3 (Low)
- **Files:** `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`
- **Problem:** Five unused `create-next-app` starter SVGs remain in `public/`.
- **Evidence:** `grep` confirms zero references across `app/` and `components/`.
- **Recommended Fix:** Remove unused starter SVGs.

#### `F-13` — Outdated Template `README.md`
- **Severity:** P3 (Low)
- **File:** `README.md` (lines 1–36)
- **Problem:** Still contains default `create-next-app` template referencing `Geist` font instead of LeadZen's setup (`Inter` / `Inter_Tight`, `auth:migrate`, `BETTER_AUTH_SETUP.md`).
- **Recommended Fix:** Update `README.md` to accurately reflect LeadZen.

#### `F-14` — `pg` SSL Mode Alias Warning in Logs
- **Severity:** P3 (Low)
- **Files:** `lib/db.ts`, `.env`
- **Problem:** `pg-connection-string` emits a warning that `sslmode=require` is aliased to `verify-full` and will change in `pg` v9.
- **Evidence:** Observed during DB connection and `next build` / migration checks.
- **Recommended Fix:** Document in `BETTER_AUTH_SETUP.md` / `PERFORMANCE_AUDIT.md`; do not modify user Neon connection strings in `.env`.

