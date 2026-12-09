# LeadZen — Database Migration Guide

## 1. Environment & Connection Rules

- **`DATABASE_URL`**: Neon **pooled** (`-pooler`) connection string. Used exclusively by the Next.js application runtime (`lib/db.ts`).
- **`DATABASE_URL_UNPOOLED`**: Neon **direct** (unpooled) connection string. Used exclusively by migration scripts (`scripts/migrate-auth.mjs` and `scripts/migrate-db.mjs`).

---

## 2. Safety Guard on `scripts/migrate-db.mjs`

`npm run db:migrate` inspects PostgreSQL before executing any DDL:
1. Queries `current_database()`, `current_schema()`, and `current_setting('neon.branch_id', true)`.
2. Verifies all 4 Better Auth tables (`user`, `session`, `account`, `verification`) already exist.
3. **Refuses to execute** unless `--confirm-branch=<neon_branch_id>` or `NEON_DEV_BRANCH_ID=<neon_branch_id>` matches the live `neon.branch_id` reported by Neon.
4. Tracks applied `.sql` files and SHA-256 checksums in `schema_migrations` inside a transaction (`BEGIN` / `COMMIT` / `ROLLBACK`), preventing accidental re-execution of altered migrations.

---

## 3. Running Migrations on a Verified Neon Development Branch

```bash
# 1. Ensure Better Auth tables exist (if running on a fresh branch)
npm run auth:migrate -- --yes

# 2. Run versioned SQL migrations after positively verifying the Neon branch ID
npm run db:migrate -- --confirm-branch=<verified-dev-branch-id>
```

---

## 4. Rollback Guidance (`001_leads_schema.sql`)

If `001_leads_schema.sql` must be reverted on a **non-production** development branch (only when safe to discard lead-capture tables, never touching Better Auth tables `user`, `session`, `account`, `verification`):

```sql
BEGIN;
DROP TABLE IF EXISTS rate_limit_buckets;
DROP TABLE IF EXISTS partner_applications;
DROP TABLE IF EXISTS quote_requests;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS contacts;
DROP TABLE IF EXISTS service_verticals;
DELETE FROM schema_migrations WHERE id = '001_leads_schema.sql';
COMMIT;
```

