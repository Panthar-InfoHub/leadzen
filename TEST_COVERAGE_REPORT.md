# LeadZen — Test Coverage Report

**Project:** LeadZen (`leadzen`)  
**Branch:** `feature/better-auth-neon`  
**Test Runner:** Node.js `v24.13.0` built-in `node:test` (`npm test`)  

---

## 1. Automated Unit & Configuration Tests (`npm test`)

Executed `npm test` (`node --test tests/*.test.ts`): **17/17 tests passed across 4 suites** (`0` failed, `0` skipped).

| Suite | File | Cases | Covered Behavior |
| :--- | :--- | :---: | :--- |
| **Form Validation** | `tests/validation.test.ts` | 6 | `validateRequired`, `validateEmail`, `validatePhone` (10/11-digit), `formatPhone`, `validateZip` (5-digit & ZIP+4), `hasErrors` |
| **Redirect Security** | `tests/safe-redirect.test.ts` | 3 | `getSafeCallbackUrl`: safe relative paths, empty/null fallback, rejection of external URLs, `//...`, `/\...`, `javascript:`, and CRLF injection |
| **Env & Config Guards** | `tests/env-security.test.ts` | 5 | Isolated process tests verifying `lib/db.ts` and `lib/auth.ts` throw on missing `DATABASE_URL`, missing/short `BETTER_AUTH_SECRET`, invalid/non-HTTP `BETTER_AUTH_URL`, missing Google credentials, plus `getSiteUrl()` |
| **Proxy & Auth Policy** | `tests/proxy-and-auth.test.ts` | 3 | `proxy()` HTTP `307` redirect with `callbackUrl` when cookie absent, passthrough when cookie present, and `auth.options` verifying Google-only + `emailAndPassword.enabled === false` + `trustedOrigins` |

---

## 2. Live Runtime & Build Verification (`next start` on isolated port `3108`)

- **`GET /`**: `200` — updated `FinalCta` copy present, OpenGraph tags rendered, homepage sections preserved.
- **`GET /robots.txt`**: `200` — disallows `/dashboard`, `/login`, `/api/`.
- **`GET /sitemap.xml`**: `200` — excludes `/dashboard` and `/login`.
- **`GET /this-route-does-not-exist`**: `404` — renders custom LeadZen NotFound page.
- **`GET /login`**: `200` — includes `noindex` and `Continue with Google` button.
- **`GET /dashboard` (no cookie)**: `307` → `/login?callbackUrl=%2Fdashboard`.
- **`GET /dashboard` (forged cookie)**: passes `proxy.ts`, rejected by `getServerSession()` (streams `NEXT_REDIRECT` to `/login`, `noindex` present, 0 user fields leaked).
- **`POST /api/auth/sign-in/social`**: `200` — returns `accounts.google.com` OAuth URL with `state`, `code_challenge`, and callback URI.
- **`POST /api/auth/sign-in/email`**: `400` — confirms email/password auth disabled.

---

## 3. Gaps / Not Automatically Tested

- **Live Google OAuth Interactive Flow:** Redirecting through Google's hosted login & consent UI with a real Google account and completing `/api/auth/callback/google` into `/dashboard` + Sign Out requires interactive browser testing.
- **UI Component Interaction Tests:** No DOM/browser test suite (e.g., React Testing Library / Playwright) is installed for interactive testing of `QuoteDialog`, `QuoteForm`, `PartnerForm`, `ServicesMenu`, or `MobileNav`.
- **Error Boundary Rendering:** `app/error.tsx` and `app/global-error.tsx` were verified by TypeScript, ESLint, and Next.js build compilation, not triggered via a fault-injection browser test.

