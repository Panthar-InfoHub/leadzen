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
  formatPhone,
  hasErrors,
  validateConsent,
  validateEmail,
  validatePhone,
  validateRequired,
  validateZip,
} = jiti("../lib/validation") as typeof import("@/lib/validation");

describe("lib/validation", () => {
  it("validates required strings after trimming", () => {
    assert.equal(validateRequired("Jane Doe", "Full name"), undefined);
    assert.equal(validateRequired("   ", "Full name"), "Full name is required.");
    assert.equal(validateRequired("", "Company"), "Company is required.");
  });

  it("validates email format", () => {
    assert.equal(validateEmail("jane@leadzen.example"), undefined);
    assert.equal(validateEmail(" jane@leadzen.example "), undefined);
    assert.equal(validateEmail(""), "Email is required.");
    assert.equal(validateEmail("not-an-email"), "Enter a valid email address.");
    assert.equal(validateEmail("a@b.c"), "Enter a valid email address.");
  });

  it("validates 10-digit and 11-digit US phone numbers", () => {
    assert.equal(validatePhone("(555) 123-4567"), undefined);
    assert.equal(validatePhone("15551234567"), undefined);
    assert.equal(validatePhone(""), "Phone is required.");
    assert.equal(validatePhone("12345"), "Enter a valid 10-digit US phone number.");
    assert.equal(validatePhone("25551234567"), "Enter a valid 10-digit US phone number.");
  });

  it("formats phone input progressively", () => {
    assert.equal(formatPhone("555"), "555");
    assert.equal(formatPhone("555123"), "(555) 123");
    assert.equal(formatPhone("555123456789"), "(555) 123-4567");
  });

  it("validates 5-digit and ZIP+4 codes", () => {
    assert.equal(validateZip("10001"), undefined);
    assert.equal(validateZip("10001-1234"), undefined);
    assert.equal(validateZip("  "), "ZIP code is required.");
    assert.equal(validateZip("1234"), "Enter a valid 5-digit ZIP code.");
    assert.equal(validateZip("ABCDE"), "Enter a valid 5-digit ZIP code.");
  });

  it("detects error maps accurately", () => {
    assert.equal(hasErrors({ name: undefined, email: undefined }), false);
    assert.equal(hasErrors({ name: undefined, email: "Invalid" }), true);
  });

  it("validates affirmative consent acceptance", () => {
    assert.equal(validateConsent(true), undefined);
    assert.equal(validateConsent(false), "Please confirm your consent to continue.");
  });
});
