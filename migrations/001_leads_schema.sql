-- Migration: 001_leads_schema.sql
-- Purpose: Normalized LeadZen schema for quote requests, partner applications,
--          shared contacts/companies, service verticals, and atomic rate limiting.
-- Preserves existing Better Auth tables ("user", "session", "account", "verification").

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS service_verticals (
  id TEXT PRIMARY KEY,
  display_order SMALLINT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  form_label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO service_verticals (id, display_order, title, category, form_label, is_active)
VALUES
  ('health-life', 1, 'Health & Life', 'Protection', 'Health & Life Insurance', TRUE),
  ('auto-home', 2, 'Auto & Home', 'Insurance', 'Auto & Home Insurance', TRUE),
  ('home-services', 3, 'Home Services', 'Home services', 'Home Services', TRUE),
  ('finance', 4, 'Finance', 'Financial wellbeing', 'Finance & Debt Relief', TRUE),
  ('legal', 5, 'Legal Help', 'Legal services', 'Legal Help', TRUE),
  ('medicare', 6, 'Medicare', 'Medicare plans', 'Medicare Plans', TRUE),
  ('travel', 7, 'Travel', 'Travel planning', 'Travel', TRUE)
ON CONFLICT (id) DO UPDATE SET
  display_order = EXCLUDED.display_order,
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  form_label = EXCLUDED.form_label,
  updated_at = NOW();

CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NULL REFERENCES "user"(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  email_normalized TEXT NOT NULL UNIQUE,
  phone_e164 TEXT NOT NULL CHECK (phone_e164 ~ '^\+1\d{10}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts (user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_phone_e164 ON contacts (phone_e164);

CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160),
  name_normalized TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quote_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
  service_vertical_id TEXT NOT NULL REFERENCES service_verticals(id) ON DELETE RESTRICT,
  submitted_by_user_id TEXT NULL REFERENCES "user"(id) ON DELETE SET NULL,
  submitted_full_name TEXT NOT NULL CHECK (char_length(submitted_full_name) BETWEEN 1 AND 120),
  submitted_phone_e164 TEXT NOT NULL CHECK (submitted_phone_e164 ~ '^\+1\d{10}$'),
  zip_code VARCHAR(10) NOT NULL CHECK (zip_code ~ '^\d{5}(-\d{4})?$'),
  details TEXT NULL CHECK (details IS NULL OR char_length(details) <= 2000),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'matched', 'contacted', 'closed', 'spam')),
  consent_accepted_at TIMESTAMPTZ NOT NULL,
  submission_fingerprint TEXT NOT NULL,
  source_ip_hash TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quote_requests_contact_created
  ON quote_requests (contact_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_requests_status_created
  ON quote_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_requests_vertical
  ON quote_requests (service_vertical_id);
CREATE INDEX IF NOT EXISTS idx_quote_requests_fingerprint_created
  ON quote_requests (submission_fingerprint, created_at DESC);

CREATE TABLE IF NOT EXISTS partner_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  service_vertical_id TEXT NOT NULL REFERENCES service_verticals(id) ON DELETE RESTRICT,
  submitted_by_user_id TEXT NULL REFERENCES "user"(id) ON DELETE SET NULL,
  submitted_full_name TEXT NOT NULL CHECK (char_length(submitted_full_name) BETWEEN 1 AND 120),
  submitted_phone_e164 TEXT NOT NULL CHECK (submitted_phone_e164 ~ '^\+1\d{10}$'),
  partner_role TEXT NOT NULL CHECK (partner_role IN ('buyer', 'publisher')),
  message TEXT NULL CHECK (message IS NULL OR char_length(message) <= 2000),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'under_review', 'approved', 'rejected', 'archived')),
  consent_accepted_at TIMESTAMPTZ NOT NULL,
  submission_fingerprint TEXT NOT NULL,
  source_ip_hash TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_applications_contact_created
  ON partner_applications (contact_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_applications_company
  ON partner_applications (company_id);
CREATE INDEX IF NOT EXISTS idx_partner_applications_role_status
  ON partner_applications (partner_role, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_applications_fingerprint_created
  ON partner_applications (submission_fingerprint, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  hit_count INTEGER NOT NULL CHECK (hit_count >= 0),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_expires
  ON rate_limit_buckets (expires_at);

