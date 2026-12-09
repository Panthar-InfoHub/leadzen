# LeadZen — Lead Capture API Documentation

All lead endpoints are implemented using Next.js App Router Route Handlers (`app/api/leads/*`), strict Zod v4 validation, atomic PostgreSQL rate limiting, and parameterized SQL transactions.

**Access Policy:** Only `POST` submission endpoints are exposed publicly. No public `GET`, `PATCH`, or `DELETE` endpoints exist for reading or enumerating lead submissions.

---

## 1. `POST /api/leads/quote`

Persists a consumer quote request in a single PostgreSQL transaction (`contacts` upsert + `quote_requests` insert).

### Request Headers
- `Content-Type: application/json` (required; non-JSON returns `415`)
- Maximum body size: `16 KB` (larger bodies return `413`)

### Request Body
```json
{
  "service": "health-life",
  "name": "Jane Doe",
  "email": "jane@email.com",
  "phone": "(555) 234-5678",
  "zip": "10001",
  "details": "Optional context",
  "consentAccepted": true
}
```
> Unexpected keys are rejected (`z.strictObject`).

### Responses
- **`201 Created`** (`Cache-Control: no-store`)
  ```json
  { "ok": true, "id": "uuid", "status": "new" }
  ```
- **`422 Unprocessable Entity`** — Zod validation failure or inactive vertical
  ```json
  {
    "error": "Please review the highlighted fields and try again.",
    "fieldErrors": { "zip": "Enter a valid 5-digit ZIP code." }
  }
  ```
- **`409 Conflict`** — Matching `submission_fingerprint` received within the last `15` minutes
  ```json
  { "error": "We already received this quote request within the last 15 minutes." }
  ```
- **`429 Too Many Requests`** (`Retry-After: <seconds>`) — Exceeded `10` requests per `15`-minute window per HMAC-SHA-256 IP hash
- **`400` / `413` / `415` / `503`** — Malformed JSON or honeypot trigger / oversized payload / unsupported media type / database unavailability (no stack traces or SQL details exposed).

---

## 2. `POST /api/leads/partner`

Persists a B2B buyer or publisher inquiry in a single PostgreSQL transaction (`contacts` upsert + `companies` upsert + `partner_applications` insert).

### Request Body
```json
{
  "role": "buyer",
  "vertical": "auto-home",
  "name": "Jane Doe",
  "company": "Acme Corp",
  "email": "jane@acme.com",
  "phone": "(555) 234-5678",
  "message": "Optional volume and state requirements",
  "consentAccepted": true
}
```

### Responses
- **`201 Created`** (`Cache-Control: no-store`)
  ```json
  { "ok": true, "id": "uuid", "role": "buyer", "status": "new" }
  ```
- **`422` / `409` / `429` / `400` / `413` / `415` / `503`** — Same structured error contract as `/api/leads/quote`.

---

## 3. Future Administrative API Requirements (Not Yet Implemented)

Per Phase G, because no admin role or admin dashboard currently exists:
- Future admin endpoints (e.g., `GET /api/admin/leads`, `PATCH /api/admin/leads/[id]`) must be strictly separated from `/api/leads/*`, require a verified Better Auth session plus an explicit server-side admin role/allowlist check, implement pagination/filtering, enforce permitted status state transitions, and log changes to an audit trail.

