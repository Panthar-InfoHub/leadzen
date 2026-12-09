# LeadZen — Form-to-Database Mapping

**Branch:** `feature/better-auth-neon`  
**Schema Migration:** [migrations/001_leads_schema.sql](../migrations/001_leads_schema.sql)

---

## 1. Quote Request Form (`QuoteForm`) → `POST /api/leads/quote`

- **UI Component:** `components/quote/quote-form.tsx`
- **API Route:** `app/api/leads/quote/route.ts` → `lib/api/lead-handler.ts` → `lib/leads-db.ts` (`createQuoteRequest`)

| Form Field | Client Validation (`lib/validation.ts`) | Server Validation (`lib/schemas/leads.ts`) | Target Table & Column |
| :--- | :--- | :--- | :--- |
| `service` | Required non-empty selection | `z.enum(SERVICE_IDS)` + active DB lookup | `quote_requests.service_vertical_id` → `service_verticals.id` |
| `name` | `validateRequired` | Trimmed, whitespace-collapsed, `1..120` chars | `contacts.full_name` & immutable `quote_requests.submitted_full_name` |
| `email` | `validateEmail` | Trimmed, valid email, `<= 254` chars | `contacts.email` & `contacts.email_normalized` (lowercase) |
| `phone` | `validatePhone` (10/11-digit US) | Normalized to `+1XXXXXXXXXX` | `contacts.phone_e164` & immutable `quote_requests.submitted_phone_e164` |
| `zip` | `validateZip` (`^\d{5}(-\d{4})?$`) | Trimmed, regex-checked (`<= 10` chars) | `quote_requests.zip_code` |
| `details` | Optional textarea | Trimmed, `<= 2000` chars (`null` if empty) | `quote_requests.details` |
| `consentAccepted` | `validateConsent` (initially unchecked checkbox) | `z.literal(true)` | `quote_requests.consent_accepted_at` (`NOW()`) |
| `website` (honeypot) | Hidden offscreen input | Must be empty/omitted | Rejected with `400` if populated (not persisted) |
| *(Server derived)* | — | `getServerSession()` | `contacts.user_id` (`COALESCE`) & `quote_requests.submitted_by_user_id` |
| *(Server derived)* | — | HMAC-SHA-256 of client IP | `quote_requests.source_ip_hash` & `rate_limit_buckets.bucket_key` |
| *(Server derived)* | — | SHA-256 normalized payload hash | `quote_requests.submission_fingerprint` |

---

## 2. Partner Application Form (`PartnerForm`) → `POST /api/leads/partner`

- **UI Component:** `components/sections/partners/partner-form.tsx`
- **API Route:** `app/api/leads/partner/route.ts` → `lib/api/lead-handler.ts` → `lib/leads-db.ts` (`createPartnerApplication`)

| Form Field | Client Validation | Server Validation | Target Table & Column |
| :--- | :--- | :--- | :--- |
| `role` | Segmented toggle (`buyer` \| `publisher`) | `z.enum(["buyer", "publisher"])` | `partner_applications.partner_role` |
| `vertical` | Required non-empty selection | `z.enum(SERVICE_IDS)` + active DB lookup | `partner_applications.service_vertical_id` → `service_verticals.id` |
| `name` | `validateRequired` | Trimmed, whitespace-collapsed, `1..120` chars | `contacts.full_name` & immutable `partner_applications.submitted_full_name` |
| `company` | `validateRequired` | Trimmed, whitespace-collapsed, `1..160` chars | `companies.name` & `companies.name_normalized` (upsert) |
| `email` | `validateEmail` | Trimmed, valid email, `<= 254` chars | `contacts.email` & `contacts.email_normalized` |
| `phone` | `validatePhone` | Normalized to `+1XXXXXXXXXX` | `contacts.phone_e164` & immutable `partner_applications.submitted_phone_e164` |
| `message` | Optional textarea | Trimmed, `<= 2000` chars (`null` if empty) | `partner_applications.message` |
| `consentAccepted` | `validateConsent` (initially unchecked checkbox) | `z.literal(true)` | `partner_applications.consent_accepted_at` (`NOW()`) |
| `website` (honeypot) | Hidden input | Must be empty/omitted | Rejected with `400` if populated |
| *(Server derived)* | — | `getServerSession()` | `contacts.user_id` (`COALESCE`) & `partner_applications.submitted_by_user_id` |

---

## 3. Authentication Controls (Already Persisted via Better Auth)

- `GoogleSignInButton` (`components/auth/google-sign-in-button.tsx`) → `POST /api/auth/sign-in/social` → Better Auth tables `user`, `account`, `session`, `verification`.
- `SignOutButton` (`components/auth/sign-out-button.tsx`) → `POST /api/auth/sign-out` → Better Auth table `session`.

