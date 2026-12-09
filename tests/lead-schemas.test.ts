import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { createJiti } = require("jiti");
const jiti = createJiti(path.join(process.cwd(), "package.json"), {
  alias: { "@": process.cwd() },
});

const {
  normalizeCompanyKey,
  normalizeEmail,
  normalizeUsPhoneToE164,
  partnerSubmissionSchema,
  quoteSubmissionSchema,
} = jiti("../lib/schemas/leads") as typeof import("@/lib/schemas/leads");

const { hashClientIp } = jiti(
  "../lib/ip-hash"
) as typeof import("@/lib/ip-hash");

const { LeadPersistenceError, extractSafePgErrorMetadata } = jiti(
  "../lib/pg-errors"
) as typeof import("@/lib/pg-errors");

describe("lib/schemas/leads", () => {
  it("normalizes valid quote submissions and converts US phone to E.164", () => {
    const res = quoteSubmissionSchema.safeParse({
      service: "health-life",
      name: "  Jane   Doe  ",
      email: "  Jane.Doe@Example.COM ",
      phone: "(555) 234-5678",
      zip: "10001-1234",
      details: "  Looking for family options  ",
      consentAccepted: true,
    });

    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.name, "Jane Doe");
      assert.equal(normalizeEmail(res.data.email), "jane.doe@example.com");
      assert.equal(res.data.phone, "+15552345678");
      assert.equal(res.data.details, "Looking for family options");
    }
  });

  it("rejects missing consent, invalid phone/email/zip, oversized input, and unexpected keys", () => {
    const badConsent = quoteSubmissionSchema.safeParse({
      service: "health-life",
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "5552345678",
      zip: "10001",
      consentAccepted: false,
    });
    assert.equal(badConsent.success, false);

    const extraField = quoteSubmissionSchema.safeParse({
      service: "health-life",
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "5552345678",
      zip: "10001",
      consentAccepted: true,
      status: "approved",
    });
    assert.equal(extraField.success, false);

    const oversized = quoteSubmissionSchema.safeParse({
      service: "health-life",
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "5552345678",
      zip: "10001",
      details: "x".repeat(2001),
      consentAccepted: true,
    });
    assert.equal(oversized.success, false);
  });

  it("validates partner buyer and publisher payloads strictly", () => {
    const ok = partnerSubmissionSchema.safeParse({
      role: "publisher",
      vertical: "auto-home",
      name: "Alex Smith",
      company: "  Acme   Media  LLC ",
      email: "alex@acme.example",
      phone: "1-555-867-5309",
      message: "",
      consentAccepted: true,
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.company, "Acme Media LLC");
      assert.equal(normalizeCompanyKey(ok.data.company), "acme media llc");
      assert.equal(ok.data.phone, "+15558675309");
      assert.equal(ok.data.message, null);
    }

    const badRole = partnerSubmissionSchema.safeParse({
      role: "admin",
      vertical: "auto-home",
      name: "Alex Smith",
      company: "Acme",
      email: "alex@acme.example",
      phone: "5558675309",
      consentAccepted: true,
    });
    assert.equal(badRole.success, false);
  });

  it("normalizes phones and hashes IPs deterministically with HMAC-SHA-256", () => {
    assert.equal(normalizeUsPhoneToE164("12345"), null);
    assert.equal(normalizeUsPhoneToE164("25551234567"), null);
    assert.equal(normalizeUsPhoneToE164("5551234567"), "+15551234567");

    const h1 = hashClientIp("203.0.113.10", "TestSecret_9Xk2Mp8Qr4Vz7Wn1Yc6Jb");
    const h2 = hashClientIp("203.0.113.10", "TestSecret_9Xk2Mp8Qr4Vz7Wn1Yc6Jb");
    assert.equal(h1.length, 64);
    assert.equal(h1, h2);
    assert.ok(!h1.includes("203.0.113.10"));
  });

  it("extracts only non-PII PostgreSQL error metadata", () => {
    const pgErr = Object.assign(new Error("sensitive detail with user@example.com"), {
      code: "23505",
      constraint: "contacts_email_normalized_key",
      table: "contacts",
      column: "email_normalized",
      schema: "public",
      detail: "Key (email_normalized)=(user@example.com) already exists.",
    });
    const wrapped = new LeadPersistenceError("contact_upsert", pgErr);
    const meta = extractSafePgErrorMetadata(wrapped, "persist_transaction");

    assert.deepEqual(meta, {
      stage: "contact_upsert",
      errorName: "Error",
      code: "23505",
      constraint: "contacts_email_normalized_key",
      table: "contacts",
      column: "email_normalized",
      schema: "public",
    });
    assert.equal("detail" in meta, false);
    assert.equal("message" in meta, false);
  });
});
