import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { createJiti } = require("jiti");
const jiti = createJiti(path.join(process.cwd(), "package.json"), {
  alias: { "@": process.cwd() },
});

const { getSafeCallbackUrl } = jiti(
  "../lib/safe-redirect"
) as typeof import("@/lib/safe-redirect");

describe("lib/safe-redirect", () => {
  it("allows safe same-origin relative paths", () => {
    assert.equal(getSafeCallbackUrl("/dashboard"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/dashboard?tab=profile"), "/dashboard?tab=profile");
    assert.equal(getSafeCallbackUrl("  /  "), "/");
  });

  it("falls back when empty or whitespace", () => {
    assert.equal(getSafeCallbackUrl(undefined), "/dashboard");
    assert.equal(getSafeCallbackUrl(null), "/dashboard");
    assert.equal(getSafeCallbackUrl(""), "/dashboard");
    assert.equal(getSafeCallbackUrl("   ", "/login"), "/login");
  });

  it("rejects external URLs, protocol-relative URLs, backslashes, and control chars", () => {
    assert.equal(getSafeCallbackUrl("https://evil.example/phish"), "/dashboard");
    assert.equal(getSafeCallbackUrl("http://evil.example"), "/dashboard");
    assert.equal(getSafeCallbackUrl("//evil.example/phish"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/\\evil.example"), "/dashboard");
    assert.equal(getSafeCallbackUrl("javascript:alert(1)"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/dashboard\r\nSet-Cookie: x=1"), "/dashboard");
  });
});
