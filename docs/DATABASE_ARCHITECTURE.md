# LeadZen — Normalized Neon PostgreSQL Database Architecture

**Design Date:** 2026-12-09  
**Target Database:** Neon PostgreSQL (`pg` driver, pooled runtime `DATABASE_URL`, direct migrations `DATABASE_URL_UNPOOLED`)  
**Existing Better Auth Tables (Preserved Untouched):** `user`, `session`, `account`, `verification`

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    user {
        text id PK
        text name
        text email UK
        boolean emailVerified
        text image
        timestamptz createdAt
        timestamptz updatedAt
    }

    service_verticals {
        text id PK
        smallint display_order UK
        text title
        text category
        text form_label
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    contacts {
        uuid id PK
        text user_id FK
        text full_name
        text email
        text email_normalized UK
        text phone_e164
        timestamptz created_at
        timestamptz updated_at
    }

    companies {
        uuid id PK
        text name
        text name_normalized UK
        timestamptz created_at
        timestamptz updated_at
    }

    quote_requests {
        uuid id PK
        uuid contact_id FK
        text service_vertical_id FK
        text submitted_by_user_id FK
        text submitted_full_name
        text submitted_phone_e164
        varchar zip_code
        text details
        text status
        timestamptz consent_accepted_at
        text submission_fingerprint
        text source_ip_hash
        timestamptz created_at
        timestamptz updated_at
    }

    partner_applications {
        uuid id PK
        uuid contact_id FK
        uuid company_id FK
        text service_vertical_id FK
        text submitted_by_user_id FK
        text submitted_full_name
        text submitted_phone_e164
        text partner_role
        text message
        text status
        timestamptz consent_accepted_at
        text submission_fingerprint
        text source_ip_hash
        timestamptz created_at
        timestamptz updated_at
    }

    rate_limit_buckets {
        text bucket_key PK
        timestamptz window_start
        integer hit_count
        timestamptz expires_at
    }

    user ||--o{ contacts : "optional owner"
    user ||--o{ quote_requests : "submitted_by (optional)"
    user ||--o{ partner_applications : "submitted_by (optional)"
    contacts ||--o{ quote_requests : "requests"
    contacts ||--o{ partner_applications : "submits"
    companies ||--o{ partner_applications : "applies via"
    service_verticals ||--o{ quote_requests : "categorizes"
    service_verticals ||--o{ partner_applications : "categorizes"
```

---

## 2. Design Rationale & Normalization Principles

1. **Better Auth Compatibility:** Existing `user`, `session`, `account`, and `verification` tables remain untouched. Optional user links reference `"user"(id)` using `TEXT` (matching Better Auth's exact `user.id` column type) with `ON DELETE SET NULL` so lead records remain intact even if an auth account is deleted.
2. **Shared Entity Reuse (`contacts` & `service_verticals`):**
   - Both `QuoteForm` and `PartnerForm` collect `full_name`, `email`, and `phone` and select from the same 7 service verticals (`lib/site-data.ts`).
   - Normalizing `contacts` on `email_normalized` (`LOWER(TRIM(email))`) prevents duplicate person records when a user submits multiple quote requests or both a quote and a partner inquiry.
   - Normalizing `service_verticals` prevents invalid vertical slugs via `FOREIGN KEY` constraints while keeping display order and labels consistent with `lib/site-data.ts`.
3. **Separate Workflow Tables (`quote_requests` vs. `partner_applications`):**
   - Although both represent inbound leads, consumer quotes (`zip_code`, `details`, consumer matching lifecycle) and B2B partner onboarding (`partner_role`, `company_id`, `message`, partner review lifecycle) have distinct columns, validation rules, and status state machines. Separating them avoids sparse nullable columns and generic JSON blobs.
4. **Shared B2B Entity (`companies`):**
   - Normalizes organization names (`name_normalized`) so multiple partner inquiries from the same company (e.g., buyer + publisher, or multiple verticals) link cleanly to one company entity.
5. **Serverless-Safe Rate Limiting (`rate_limit_buckets`):**
   - Stores hashed-IP + endpoint counters in PostgreSQL so rate limits are enforced reliably across stateless Next.js serverless invocations without requiring external Redis infrastructure.

---

## 3. Table Definitions

### 3.1 `service_verticals`
Lookup table seeded with the 7 verticals in `lib/site-data.ts` (`health-life`, `auto-home`, `home-services`, `finance`, `legal`, `medicare`, `travel`).

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Stable slug matching `SERVICES[i].id` |
| `display_order` | `SMALLINT` | `NOT NULL UNIQUE` | Matches UI sequence (`1..7`) |
| `title` | `TEXT` | `NOT NULL` | Display title (e.g., `Health & Life`) |
| `category` | `TEXT` | `NOT NULL` | Category label (e.g., `Protection`) |
| `form_label` | `TEXT` | `NOT NULL` | Select dropdown label |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Soft-disable without breaking historic FKs |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Audit timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Audit timestamp |

### 3.2 `contacts`
Normalized contact identity shared across consumer quote requests and B2B partner applications.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Surrogate primary key |
| `user_id` | `TEXT` | `NULL REFERENCES "user"(id) ON DELETE SET NULL` | Optional link to authenticated Better Auth user |
| `full_name` | `TEXT` | `NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120)` | Contact's trimmed full name |
| `email` | `TEXT` | `NOT NULL CHECK (char_length(email) <= 254)` | Latest trimmed email |
| `email_normalized` | `TEXT` | `NOT NULL UNIQUE` | Lowercased trimmed email for deduplication |
| `phone_e164` | `TEXT` | `NOT NULL CHECK (phone_e164 ~ '^\+1\d{10}$')` | Normalized 10-digit US phone (`+1XXXXXXXXXX`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | First seen timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last updated timestamp |

**Indexes:** `contacts_pkey (id)`, `contacts_email_normalized_key (email_normalized)`, `idx_contacts_user_id (user_id)`, `idx_contacts_phone_e164 (phone_e164)`.

### 3.3 `companies`
Normalized B2B partner organizations.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Surrogate primary key |
| `name` | `TEXT` | `NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160)` | Trimmed organization display name |
| `name_normalized` | `TEXT` | `NOT NULL UNIQUE` | Lowercased whitespace-collapsed name |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Created timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Updated timestamp |

**Indexes:** `companies_pkey (id)`, `companies_name_normalized_key (name_normalized)`.

### 3.4 `quote_requests`
Consumer quote requests submitted via `QuoteForm`.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Surrogate primary key |
| `contact_id` | `UUID` | `NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT` | Links to requester's contact record |
| `service_vertical_id` | `TEXT` | `NOT NULL REFERENCES service_verticals(id) ON DELETE RESTRICT` | Requested service vertical |
| `submitted_by_user_id` | `TEXT` | `NULL REFERENCES "user"(id) ON DELETE SET NULL` | Authenticated user at submission time, if any |
| `submitted_full_name` | `TEXT` | `NOT NULL CHECK (char_length(submitted_full_name) BETWEEN 1 AND 120)` | Immutable snapshot of full name entered on this request |
| `submitted_phone_e164` | `TEXT` | `NOT NULL CHECK (submitted_phone_e164 ~ '^\+1\d{10}$')` | Immutable snapshot of phone entered on this request |
| `zip_code` | `VARCHAR(10)` | `NOT NULL CHECK (zip_code ~ '^\d{5}(-\d{4})?$')` | 5-digit US ZIP or ZIP+4 |
| `details` | `TEXT` | `NULL CHECK (details IS NULL OR char_length(details) <= 2000)` | Optional consumer context |
| `status` | `TEXT` | `NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'matched', 'contacted', 'closed', 'spam'))` | Quote workflow lifecycle |
| `consent_accepted_at` | `TIMESTAMPTZ` | `NOT NULL` | Timestamp of explicit affirmative consent checkbox acceptance |
| `submission_fingerprint` | `TEXT` | `NOT NULL` | SHA-256 hash used for duplicate submission window checks |
| `source_ip_hash` | `TEXT` | `NULL` | HMAC-SHA-256 hash of client IP for abuse prevention |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Submission timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last status update timestamp |

**Indexes:**
- `idx_quote_requests_contact_created (contact_id, created_at DESC)`
- `idx_quote_requests_status_created (status, created_at DESC)`
- `idx_quote_requests_vertical (service_vertical_id)`
- `idx_quote_requests_fingerprint_created (submission_fingerprint, created_at DESC)`

### 3.5 `partner_applications`
B2B buyer and publisher inquiries submitted via `PartnerForm`.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Surrogate primary key |
| `contact_id` | `UUID` | `NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT` | Partner contact person |
| `company_id` | `UUID` | `NOT NULL REFERENCES companies(id) ON DELETE RESTRICT` | Partner company |
| `service_vertical_id` | `TEXT` | `NOT NULL REFERENCES service_verticals(id) ON DELETE RESTRICT` | Target vertical / traffic vertical |
| `submitted_by_user_id` | `TEXT` | `NULL REFERENCES "user"(id) ON DELETE SET NULL` | Authenticated user at submission time, if any |
| `submitted_full_name` | `TEXT` | `NOT NULL CHECK (char_length(submitted_full_name) BETWEEN 1 AND 120)` | Immutable snapshot of full name entered on this application |
| `submitted_phone_e164` | `TEXT` | `NOT NULL CHECK (submitted_phone_e164 ~ '^\+1\d{10}$')` | Immutable snapshot of phone entered on this application |
| `partner_role` | `TEXT` | `NOT NULL CHECK (partner_role IN ('buyer', 'publisher'))` | Applicant type |
| `message` | `TEXT` | `NULL CHECK (message IS NULL OR char_length(message) <= 2000)` | Optional requirements / volume / compliance notes |
| `status` | `TEXT` | `NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'under_review', 'approved', 'rejected', 'archived'))` | Partner review lifecycle |
| `consent_accepted_at` | `TIMESTAMPTZ` | `NOT NULL` | Timestamp of explicit affirmative consent checkbox acceptance |
| `submission_fingerprint` | `TEXT` | `NOT NULL` | SHA-256 hash used for duplicate submission window checks |
| `source_ip_hash` | `TEXT` | `NULL` | HMAC-SHA-256 hash of client IP |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Submission timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last status update timestamp |

**Indexes:**
- `idx_partner_applications_contact_created (contact_id, created_at DESC)`
- `idx_partner_applications_company (company_id)`
- `idx_partner_applications_role_status (partner_role, status, created_at DESC)`
- `idx_partner_applications_fingerprint_created (submission_fingerprint, created_at DESC)`

### 3.6 `rate_limit_buckets`
Sliding/fixed-window rate-limiting buckets for public submission routes.

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `bucket_key` | `TEXT` | `PRIMARY KEY` | `<route>:<hashed_ip>` |
| `window_start` | `TIMESTAMPTZ` | `NOT NULL` | Start of active rate-limit window |
| `hit_count` | `INTEGER` | `NOT NULL CHECK (hit_count >= 0)` | Request count in current window |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | Cleanup boundary (`idx_rate_limit_expires`) |

---

## 4. Form-to-Table Mapping

| Form | Target Tables Written (Within Single Transaction) | Read/Lookup Tables |
| :--- | :--- | :--- |
| `QuoteForm` (`POST /api/leads/quote`) | `contacts` (upsert by `email_normalized`), `quote_requests` (insert), `rate_limit_buckets` (upsert) | `service_verticals`, `quote_requests` (duplicate window check), `"user"` (via `getServerSession()`, optional) |
| `PartnerForm` (`POST /api/leads/partner`) | `contacts` (upsert by `email_normalized`), `companies` (upsert by `name_normalized`), `partner_applications` (insert), `rate_limit_buckets` (upsert) | `service_verticals`, `partner_applications` (duplicate window check), `"user"` (via `getServerSession()`, optional) |
| `GoogleSignInButton` | Better Auth managed: `user`, `account`, `session`, `verification` | Better Auth managed |
| `SignOutButton` | Better Auth managed: `session` | Better Auth managed |

---

## 5. Lifecycle, Integrity, Contact Update & Rate-Limit Rules

- **Deliberate Contact Update Policy (`contacts`):**
  - Deduplicated by `email_normalized`.
  - On conflict, updates `full_name` and `phone_e164` only when values changed (`IS DISTINCT FROM`), bumps `updated_at` only on change, preserves `created_at`, and preserves existing `user_id` via `COALESCE(contacts.user_id, EXCLUDED.user_id)` so a contact is never silently reassigned across accounts.
  - Every `quote_requests` and `partner_applications` row records immutable `submitted_full_name` and `submitted_phone_e164` snapshots from the validated submission.
- **Consent Policy:** `consent_accepted_at` is recorded (`NOW()`) only after the visitor affirmatively checks the required consent checkbox (`consentAccepted: z.literal(true)`).
- **Rate Limiting (`rate_limit_buckets`):** Atomic PostgreSQL upsert enforcing **10 requests per 15-minute window (900 seconds)** per `(route, HMAC-SHA-256(ip))`. Expired rows (`expires_at < NOW()`) are cleaned up opportunistically in batches (`DELETE ... WHERE bucket_key IN (SELECT ... LIMIT 100)`).
- **Workflow-Specific Lifecycles:**
  - `quote_requests.status`: `new` → `matched` → `contacted` → `closed` (or `spam`)
  - `partner_applications.status`: `new` → `under_review` → `approved` / `rejected` → `archived`
- **Referential Integrity:** `ON DELETE RESTRICT` on `contacts`, `companies`, and `service_verticals` prevents orphaned leads; `ON DELETE SET NULL` on `"user"(id)` ensures deleting an auth user does not break lead history.
- **Duplicate Prevention:** 15-minute `submission_fingerprint` SHA-256 check rejects identical repeat submissions with HTTP `409 Conflict`.
- **Migrations Tracking (`schema_migrations`):** Versioned SQL files under `migrations/` are checksum-verified and recorded in `schema_migrations`.

