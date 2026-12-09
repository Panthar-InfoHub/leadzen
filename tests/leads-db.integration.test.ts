import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { Pool } from "pg";

if (fs.existsSync(".env")) process.loadEnvFile(".env");
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

const require = createRequire(import.meta.url);
const { createJiti } = require("jiti");
const jiti = createJiti(path.join(process.cwd(), "package.json"), {
  alias: { "@": process.cwd() },
});

const testDbUrl = process.env.TEST_DATABASE_URL?.trim();
const confirmedDevBranch = process.env.NEON_DEV_BRANCH_ID?.trim();
const candidateUrl = testDbUrl || (confirmedDevBranch ? process.env.DATABASE_URL?.trim() : "");

const skipReason = !candidateUrl
  ? "Set TEST_DATABASE_URL (or NEON_DEV_BRANCH_ID matching the verified dev branch) to run live PostgreSQL integration tests."
  : false;

describe("PostgreSQL lead persistence & rate-limit integration", { skip: skipReason }, () => {
  let pool: Pool;
  const createdQuoteIds: string[] = [];
  const createdPartnerIds: string[] = [];
  const createdContactIds: string[] = [];
  const createdCompanyIds: string[] = [];
  const createdRateKeys: string[] = [];

  before(async () => {
    pool = new Pool({
      connectionString: candidateUrl,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });

    if (!testDbUrl && confirmedDevBranch) {
      const res = await pool.query<{ branch: string | null }>(
        `SELECT current_setting('neon.branch_id', true) AS branch`
      );
      const actualBranch = res.rows[0]?.branch;
      if (actualBranch !== confirmedDevBranch) {
        throw new Error(
          `Branch mismatch: expected ${confirmedDevBranch}, got ${actualBranch ?? "unknown"}`
        );
      }
    }
  });

  after(async () => {
    if (!pool) return;
    if (createdQuoteIds.length > 0) {
      await pool.query(`DELETE FROM quote_requests WHERE id = ANY($1::uuid[])`, [
        createdQuoteIds,
      ]);
    }
    if (createdPartnerIds.length > 0) {
      await pool.query(
        `DELETE FROM partner_applications WHERE id = ANY($1::uuid[])`,
        [createdPartnerIds]
      );
    }
    if (createdContactIds.length > 0) {
      await pool.query(`DELETE FROM contacts WHERE id = ANY($1::uuid[])`, [
        createdContactIds,
      ]);
    }
    if (createdCompanyIds.length > 0) {
      await pool.query(`DELETE FROM companies WHERE id = ANY($1::uuid[])`, [
        createdCompanyIds,
      ]);
    }
    if (createdRateKeys.length > 0) {
      await pool.query(
        `DELETE FROM rate_limit_buckets WHERE bucket_key = ANY($1::text[])`,
        [createdRateKeys]
      );
    }
    await pool.end();
  });

  it("persists anonymous quotes, deduplicates 15m repeats, and enforces contact update snapshots", async () => {
    const {
      DuplicateSubmissionError,
      InvalidVerticalError,
      createPartnerApplication,
      createQuoteRequest,
    } = jiti("../lib/leads-db") as typeof import("@/lib/leads-db");

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `LeadTest+${suffix}@Example.com`;

    const q1 = await createQuoteRequest(
      {
        service: "health-life",
        name: "Jane Original",
        email,
        phone: "+15551112222",
        zip: "10001",
        details: "Initial quote context; DROP TABLE quote_requests;--",
        consentAccepted: true,
      },
      { userId: null, sourceIpHash: "test-ip-hash-1", db: pool }
    );
    createdQuoteIds.push(q1.id);
    assert.equal(q1.status, "new");

    // Duplicate within 15 minutes must throw DuplicateSubmissionError
    await assert.rejects(
      () =>
        createQuoteRequest(
          {
            service: "health-life",
            name: "Jane Original",
            email: email.toLowerCase(),
            phone: "+15551112222",
            zip: "10001",
            details: "Initial quote context; DROP TABLE quote_requests;--",
            consentAccepted: true,
          },
          { userId: null, sourceIpHash: "test-ip-hash-1", db: pool }
        ),
      DuplicateSubmissionError
    );

    // Repeat submission with updated name/phone & partner application reuses contact,
    // updates contact info, and keeps historical snapshot on first quote_requests row.
    const p1 = await createPartnerApplication(
      {
        role: "buyer",
        vertical: "auto-home",
        name: "Jane Updated",
        company: `Acme Test ${suffix}`,
        email: email.toLowerCase(),
        phone: "+15559990000",
        message: "Looking for 50 leads/week",
        consentAccepted: true,
      },
      { userId: null, sourceIpHash: "test-ip-hash-1", db: pool }
    );
    createdPartnerIds.push(p1.id);

    const quoteRow = await pool.query<{
      contact_id: string;
      submitted_full_name: string;
      submitted_phone_e164: string;
      consent_accepted_at: Date;
    }>(
      `SELECT contact_id, submitted_full_name, submitted_phone_e164, consent_accepted_at
       FROM quote_requests WHERE id = $1`,
      [q1.id]
    );
    assert.equal(quoteRow.rows[0].submitted_full_name, "Jane Original");
    assert.equal(quoteRow.rows[0].submitted_phone_e164, "+15551112222");
    assert.ok(quoteRow.rows[0].consent_accepted_at instanceof Date);

    const partnerRow = await pool.query<{
      contact_id: string;
      company_id: string;
      submitted_full_name: string;
      submitted_phone_e164: string;
    }>(
      `SELECT contact_id, company_id, submitted_full_name, submitted_phone_e164
       FROM partner_applications WHERE id = $1`,
      [p1.id]
    );
    assert.equal(partnerRow.rows[0].contact_id, quoteRow.rows[0].contact_id);
    assert.equal(partnerRow.rows[0].submitted_full_name, "Jane Updated");
    assert.equal(partnerRow.rows[0].submitted_phone_e164, "+15559990000");

    createdContactIds.push(quoteRow.rows[0].contact_id);
    createdCompanyIds.push(partnerRow.rows[0].company_id);

    const contactRow = await pool.query<{ full_name: string; phone_e164: string }>(
      `SELECT full_name, phone_e164 FROM contacts WHERE id = $1`,
      [quoteRow.rows[0].contact_id]
    );
    assert.equal(contactRow.rows[0].full_name, "Jane Updated");
    assert.equal(contactRow.rows[0].phone_e164, "+15559990000");

    // Unknown vertical rolls back transaction cleanly
    await assert.rejects(
      () =>
        createQuoteRequest(
          {
            service: "non-existent-vertical",
            name: "Rollback Check",
            email: `rollback-${suffix}@example.com`,
            phone: "+15551112222",
            zip: "10001",
            details: null,
            consentAccepted: true,
          },
          { userId: null, sourceIpHash: null, db: pool }
        ),
      InvalidVerticalError
    );
    const orphanContact = await pool.query(
      `SELECT id FROM contacts WHERE email_normalized = $1`,
      [`rollback-${suffix}@example.com`]
    );
    assert.equal(orphanContact.rows.length, 0);
  });

  it("enforces atomic rate limiting under concurrent requests", async () => {
    const { checkAndConsumeRateLimit } = jiti(
      "../lib/rate-limit"
    ) as typeof import("@/lib/rate-limit");

    const routeKey = `test-rl-${Date.now()}`;
    const ipHash = `ip-${Math.random().toString(36).slice(2)}`;
    createdRateKeys.push(`${routeKey}:${ipHash}`);

    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        checkAndConsumeRateLimit(routeKey, ipHash, {
          db: pool,
          windowSeconds: 60,
          maxHits: 10,
        })
      )
    );

    const allowedCount = results.filter((r) => r.allowed).length;
    const blockedCount = results.filter((r) => !r.allowed).length;
    assert.equal(allowedCount, 10);
    assert.equal(blockedCount, 2);
  });
});

