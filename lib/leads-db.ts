import crypto from "node:crypto";
import type { Pool, PoolClient } from "pg";

import { pool } from "@/lib/db";
import { LeadPersistenceError } from "@/lib/pg-errors";
import {
  normalizeCompanyKey,
  normalizeEmail,
  type PartnerSubmissionInput,
  type QuoteSubmissionInput,
} from "@/lib/schemas/leads";

if (typeof window !== "undefined") {
  throw new Error("lib/leads-db.ts must only be imported on the server.");
}

export const DUPLICATE_WINDOW_MINUTES = 15;

export class DuplicateSubmissionError extends Error {
  constructor(message = "A matching request was already submitted recently.") {
    super(message);
    this.name = "DuplicateSubmissionError";
  }
}

export class InvalidVerticalError extends Error {
  constructor(message = "Selected service is unavailable.") {
    super(message);
    this.name = "InvalidVerticalError";
  }
}

export { LeadPersistenceError };

export function buildQuoteFingerprint(input: QuoteSubmissionInput): string {
  const payload = [
    "quote",
    input.service,
    normalizeEmail(input.email),
    input.zip.trim(),
    input.details ?? "",
  ].join("|");
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function buildPartnerFingerprint(input: PartnerSubmissionInput): string {
  const payload = [
    "partner",
    input.role,
    input.vertical,
    normalizeCompanyKey(input.company),
    normalizeEmail(input.email),
    input.message ?? "",
  ].join("|");
  return crypto.createHash("sha256").update(payload).digest("hex");
}

async function ensureActiveVertical(client: PoolClient, verticalId: string) {
  const res = await client.query<{ id: string }>(
    `SELECT id FROM service_verticals WHERE id = $1 AND is_active = TRUE LIMIT 1`,
    [verticalId]
  );
  if (res.rows.length === 0) {
    throw new InvalidVerticalError();
  }
}

/**
 * Deliberate contact update policy:
 * - Deduplicates by `email_normalized`.
 * - Updates `full_name` and `phone_e164` only when changed, bumping `updated_at` only on change.
 * - Preserves `created_at`.
 * - Preserves existing `user_id` via `COALESCE(contacts.user_id, EXCLUDED.user_id)`.
 */
async function upsertContact(
  client: PoolClient,
  params: {
    fullName: string;
    email: string;
    phoneE164: string;
    userId: string | null;
  }
): Promise<string> {
  const emailNormalized = normalizeEmail(params.email);
  const res = await client.query<{ id: string }>(
    `
    INSERT INTO contacts (user_id, full_name, email, email_normalized, phone_e164)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (email_normalized) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      email = EXCLUDED.email,
      phone_e164 = EXCLUDED.phone_e164,
      user_id = COALESCE(contacts.user_id, EXCLUDED.user_id),
      updated_at = CASE
        WHEN contacts.full_name IS DISTINCT FROM EXCLUDED.full_name
          OR contacts.email IS DISTINCT FROM EXCLUDED.email
          OR contacts.phone_e164 IS DISTINCT FROM EXCLUDED.phone_e164
          OR (contacts.user_id IS NULL AND EXCLUDED.user_id IS NOT NULL)
        THEN NOW()
        ELSE contacts.updated_at
      END
    RETURNING id
    `,
    [params.userId, params.fullName, params.email, emailNormalized, params.phoneE164]
  );
  return res.rows[0].id;
}

async function upsertCompany(client: PoolClient, companyName: string): Promise<string> {
  const nameNormalized = normalizeCompanyKey(companyName);
  const res = await client.query<{ id: string }>(
    `
    INSERT INTO companies (name, name_normalized)
    VALUES ($1, $2)
    ON CONFLICT (name_normalized) DO UPDATE SET
      name = EXCLUDED.name,
      updated_at = CASE
        WHEN companies.name IS DISTINCT FROM EXCLUDED.name THEN NOW()
        ELSE companies.updated_at
      END
    RETURNING id
    `,
    [companyName, nameNormalized]
  );
  return res.rows[0].id;
}

export async function createQuoteRequest(
  input: QuoteSubmissionInput,
  context: { userId: string | null; sourceIpHash: string | null; db?: Pool }
): Promise<{ id: string; status: string }> {
  const db = context.db ?? pool;
  const fingerprint = buildQuoteFingerprint(input);
  let stage = "pool_connect";
  const client = await db.connect();

  try {
    stage = "begin_transaction";
    await client.query("BEGIN");

    stage = "check_vertical";
    await ensureActiveVertical(client, input.service);

    // Serialize duplicate checks per fingerprint within the transaction.
    stage = "advisory_lock";
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1::text))`, [
      fingerprint,
    ]);

    stage = "duplicate_check";
    const dup = await client.query<{ id: string }>(
      `
      SELECT id
      FROM quote_requests
      WHERE submission_fingerprint = $1
        AND created_at >= NOW() - make_interval(mins => $2)
      LIMIT 1
      `,
      [fingerprint, DUPLICATE_WINDOW_MINUTES]
    );
    if (dup.rows.length > 0) {
      throw new DuplicateSubmissionError(
        "We already received this quote request within the last 15 minutes."
      );
    }

    stage = "contact_upsert";
    const contactId = await upsertContact(client, {
      fullName: input.name,
      email: input.email.trim(),
      phoneE164: input.phone,
      userId: context.userId,
    });

    stage = "quote_insert";
    const inserted = await client.query<{ id: string; status: string }>(
      `
      INSERT INTO quote_requests (
        contact_id,
        service_vertical_id,
        submitted_by_user_id,
        submitted_full_name,
        submitted_phone_e164,
        zip_code,
        details,
        status,
        consent_accepted_at,
        submission_fingerprint,
        source_ip_hash
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'new', NOW(), $8, $9)
      RETURNING id, status
      `,
      [
        contactId,
        input.service,
        context.userId,
        input.name,
        input.phone,
        input.zip,
        input.details,
        fingerprint,
        context.sourceIpHash,
      ]
    );

    stage = "commit_transaction";
    await client.query("COMMIT");
    return inserted.rows[0];
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors if connection was lost.
    }
    if (
      err instanceof DuplicateSubmissionError ||
      err instanceof InvalidVerticalError
    ) {
      throw err;
    }
    throw new LeadPersistenceError(stage, err);
  } finally {
    client.release();
  }
}

export async function createPartnerApplication(
  input: PartnerSubmissionInput,
  context: { userId: string | null; sourceIpHash: string | null; db?: Pool }
): Promise<{ id: string; role: string; status: string }> {
  const db = context.db ?? pool;
  const fingerprint = buildPartnerFingerprint(input);
  let stage = "pool_connect";
  const client = await db.connect();

  try {
    stage = "begin_transaction";
    await client.query("BEGIN");

    stage = "check_vertical";
    await ensureActiveVertical(client, input.vertical);

    stage = "advisory_lock";
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1::text))`, [
      fingerprint,
    ]);

    stage = "duplicate_check";
    const dup = await client.query<{ id: string }>(
      `
      SELECT id
      FROM partner_applications
      WHERE submission_fingerprint = $1
        AND created_at >= NOW() - make_interval(mins => $2)
      LIMIT 1
      `,
      [fingerprint, DUPLICATE_WINDOW_MINUTES]
    );
    if (dup.rows.length > 0) {
      throw new DuplicateSubmissionError(
        "We already received this partner inquiry within the last 15 minutes."
      );
    }

    stage = "contact_upsert";
    const contactId = await upsertContact(client, {
      fullName: input.name,
      email: input.email.trim(),
      phoneE164: input.phone,
      userId: context.userId,
    });

    stage = "company_upsert";
    const companyId = await upsertCompany(client, input.company);

    stage = "partner_insert";
    const inserted = await client.query<{
      id: string;
      partner_role: string;
      status: string;
    }>(
      `
      INSERT INTO partner_applications (
        contact_id,
        company_id,
        service_vertical_id,
        submitted_by_user_id,
        submitted_full_name,
        submitted_phone_e164,
        partner_role,
        message,
        status,
        consent_accepted_at,
        submission_fingerprint,
        source_ip_hash
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', NOW(), $9, $10)
      RETURNING id, partner_role, status
      `,
      [
        contactId,
        companyId,
        input.vertical,
        context.userId,
        input.name,
        input.phone,
        input.role,
        input.message,
        fingerprint,
        context.sourceIpHash,
      ]
    );

    stage = "commit_transaction";
    await client.query("COMMIT");
    return {
      id: inserted.rows[0].id,
      role: inserted.rows[0].partner_role,
      status: inserted.rows[0].status,
    };
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors if connection was lost.
    }
    if (
      err instanceof DuplicateSubmissionError ||
      err instanceof InvalidVerticalError
    ) {
      throw err;
    }
    throw new LeadPersistenceError(stage, err);
  } finally {
    client.release();
  }
}

