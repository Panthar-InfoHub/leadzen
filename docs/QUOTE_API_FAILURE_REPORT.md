# LeadZen — Quote API 503 Failure Root-Cause Report

**Branch:** `feature/better-auth-neon`  
**Date:** 2026-12-09  
**Target Neon Database:** `neondb` (`neon.branch_id = br-fancy-water-bdkandrn`)

---

## 1. Exact Root Cause

`POST /api/leads/quote` failed with `503 Service Unavailable` because **`migrations/001_leads_schema.sql` had not yet been applied** to the configured Neon database (`neondb`, branch `br-fancy-water-bdkandrn`).

Prior to remediation, only Better Auth's 4 tables (`account`, `session`, `user`, `verification`) existed in `public` schema. When `QuoteForm` submitted a valid payload, execution passed JSON parsing, strict Zod validation, and honeypot filtering, and failed at the first database query (`checkAndConsumeRateLimit` in `lib/rate-limit.ts`) because `rate_limit_buckets` did not exist.

Additionally, `scripts/migrate-db.mjs` contained TypeScript syntax (`as { ... }`, parameter/generic type annotations) inside an `.mjs` file, which caused `SyntaxError: Unexpected identifier 'as'` when invoked via `node scripts/migrate-db.mjs`.

---

## 2. PostgreSQL Error & Failing Operation

- **PostgreSQL Error Code:** `42P01` (`undefined_table`)
- **Error Message Reproduced:** `relation "rate_limit_buckets" does not exist`
- **Failing Operation:** `checkAndConsumeRateLimit` (`INSERT INTO rate_limit_buckets ...`) called from `handleLeadSubmission` (`lib/api/lead-handler.ts`)
- **Initial Logger Output:** `[api:leads-quote] Lead persistence failed: { errorName: 'error' }` (lacked `code`, `stage`, and `requestId`).

---

## 3. Phone Validation Verification (`(244) 444-4444`)

- Checked both client (`lib/validation.ts`) and server (`lib/schemas/leads.ts`) validation for the reported payload (`"(244) 444-4444"`).
- `normalizeUsPhoneToE164("(244) 444-4444")` strips non-digits to 10 digits (`"2444444444"`) and produces `"+12444444444"`, which satisfies `/^\+1\d{10}$/` in `contacts.phone_e164` and `quote_requests.submitted_phone_e164`.
- Validation did not fail on this input; execution proceeded to PostgreSQL persistence. (Note: strict NANPA area-code validation is not enforced—only 10-digit or `1`+10-digit US formatting is enforced.)

---

## 4. Exact Fixes & Files Changed

1. **Fixed ESM Migration Runner (`scripts/migrate-db.mjs`):**
   - Removed TypeScript type annotations from `.mjs` so `npm run db:migrate -- --confirm-branch=br-fancy-water-bdkandrn` executes cleanly under Node.js 24.
2. **Applied Versioned Migration (`migrations/001_leads_schema.sql`):**
   - Executed `npm run db:migrate -- --confirm-branch=br-fancy-water-bdkandrn` over `DATABASE_URL_UNPOOLED`.
   - Created `schema_migrations`, `service_verticals` (seeded with all 7 verticals), `contacts`, `companies`, `quote_requests`, `partner_applications`, and `rate_limit_buckets`, preserving Better Auth tables untouched.
3. **Improved Safe Structured Diagnostics (`lib/pg-errors.ts`, `lib/api/lead-handler.ts`, `lib/leads-db.ts`):**
   - Added `requestId` (`X-Request-Id` header + log field), `stage` tracking (`ip_hash`, `rate_limit`, `session_lookup`, `persist_transaction`, plus transaction sub-stages via `LeadPersistenceError`), and `extractSafePgErrorMetadata()` capturing `code`, `constraint`, `table`, `column`, and `schema` without logging `message`, `detail`, payloads, IPs, or secrets.
   - Wrapped `ROLLBACK` in a safe `try/catch` inside `lib/leads-db.ts` so connection-loss errors are never masked, and made `pg_advisory_xact_lock(hashtext($1::text))` explicitly typed.
4. **Reduced Rate-Limit Query Overhead (`lib/rate-limit.ts`):**
   - Made expired-bucket cleanup probabilistic (~5% of requests) with a safe `.catch(() => {})` so non-critical cleanup never delays or blocks lead persistence.
5. **Added Safe Metadata Unit Test (`tests/lead-schemas.test.ts`):**
   - Verified `extractSafePgErrorMetadata` excludes `message` and `detail` while preserving `code`, `constraint`, `table`, `column`, `schema`, and `stage`.

---

## 5. Database Verification Evidence

- `pg_tables` (`public` schema): `account`, `companies`, `contacts`, `partner_applications`, `quote_requests`, `rate_limit_buckets`, `schema_migrations`, `service_verticals`, `session`, `user`, `verification`.
- `schema_migrations`: `001_leads_schema.sql` recorded.
- `service_verticals`: all 7 verticals (`health-life`, `auto-home`, `home-services`, `finance`, `legal`, `medicare`, `travel`) active and ordered `1..7`.
- Live PostgreSQL integration suite (`NEON_DEV_BRANCH_ID=br-fancy-water-bdkandrn npm test`): **25/25 tests passed across 6 suites**, including real Neon quote/partner transactions, contact update snapshots, 15-minute duplicate detection, invalid-vertical transaction rollback, and 12-way concurrent atomic rate limiting.

---

## 6. API Test Results (Live `next start` + `http://localhost:3000`)

- `POST http://localhost:3000/api/leads/quote` with reported payload (`Dev Sahu`, `(244) 444-4444`, `28400`): **`201 Created`** (`{ ok: true, id: "8c30a21f-5d9c-4c95-ab1f-931af43e43ca", status: "new" }`), verified persisted in `quote_requests` (`submitted_phone_e164: "+12444444444"`, `zip_code: "28400"`) and `contacts`, then cleaned up.
- `POST /api/leads/quote` (valid, isolated `next start`): **`201 Created`** (`id: "05082f67-407b-4b2f-9949-79e8f2644b2e"`).
- `POST /api/leads/quote` (duplicate within 15m): **`409 Conflict`** (`"We already received this quote request within the last 15 minutes."`).
- `POST /api/leads/quote` (missing/invalid fields + missing consent): **`422 Unprocessable Entity`** with field-level `fieldErrors`.
- `POST /api/leads/quote` (unexpected `userId` key): **`422 Unprocessable Entity`**.
- `POST /api/leads/partner` (valid buyer): **`201 Created`**, reusing existing `contact_id` and linking `company_id`.
- `11` rapid `POST /api/leads/quote` requests from fresh IP: first `10` returned **`201`**, `11th` returned **`429 Too Many Requests`**.
- Unavailable DB (`DATABASE_URL` pointing to closed port): **`503 Service Unavailable`** with generic client error message.

---

## 7. Browser Test Results & Remaining Limitations

- **Browser Automation Limitation:** Invoking the Chrome DevTools `browser` subagent failed because Chrome remote debugging was not active on the host (`ENOENT` on `/home/dev/.config/google-chrome/DevToolsActivePort`). Interactive UI verification of `QuoteForm` in Chrome could not be executed via DevTools automation in this session and should be visually verified by submitting the form in your open browser window.
- **Note on Existing Row:** Neon `quote_requests` contains 1 existing `auto-home` row (`09fe2c1e-d347-4b97-8301-eddb04ab4b2f`, `created_at: 2026-12-09T10:00:43.989Z`) persisted right after the migration was applied.
- **Live Google OAuth Consent Screen:** Still requires interactive browser completion with a real Google account (Better Auth API/redirect/session checks remain passing).

