import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { createJiti } = require("jiti");
const jiti = createJiti(path.join(process.cwd(), "package.json"), {
  alias: { "@": process.cwd() },
});

const { getSiteUrl } = jiti("../lib/site-url") as typeof import("@/lib/site-url");

function runIsolatedModule(target: string, env: Record<string, string>) {
  return spawnSync(
    process.execPath,
    [
      "-e",
      `
      const path = require("node:path");
      const { createJiti } = require("jiti");
      const jiti = createJiti(path.join(process.cwd(), "package.json"), {
        alias: { "@": process.cwd() },
      });
      jiti(process.argv[1]);
      `,
      target,
    ],
    {
      cwd: process.cwd(),
      env: {
        NODE_ENV: process.env.NODE_ENV ?? "test",
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        ...env,
      },
      encoding: "utf8",
    }
  );
}

describe("Environment & configuration guards", () => {
  it("fails clearly when DATABASE_URL is missing", () => {
    const res = runIsolatedModule("./lib/db.ts", {});
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /Missing required environment variable: DATABASE_URL/);
  });

  it("fails clearly when BETTER_AUTH_SECRET is missing or shorter than 32 chars", () => {
    const baseEnv = {
      DATABASE_URL: "postgresql://user:pass@localhost:5432/testdb",
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "test-client-id",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
    };

    const missing = runIsolatedModule("./lib/auth.ts", baseEnv);
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Missing required environment variable: BETTER_AUTH_SECRET/);

    const short = runIsolatedModule("./lib/auth.ts", {
      ...baseEnv,
      BETTER_AUTH_SECRET: "too-short-secret",
    });
    assert.notEqual(short.status, 0);
    assert.match(short.stderr, /BETTER_AUTH_SECRET must be at least 32 characters long/);
  });

  it("fails clearly when BETTER_AUTH_URL is invalid or uses a disallowed scheme", () => {
    const baseEnv = {
      DATABASE_URL: "postgresql://user:pass@localhost:5432/testdb",
      BETTER_AUTH_SECRET: "a".repeat(32),
      GOOGLE_CLIENT_ID: "test-client-id",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
    };

    const invalid = runIsolatedModule("./lib/auth.ts", {
      ...baseEnv,
      BETTER_AUTH_URL: "not-a-url",
    });
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /BETTER_AUTH_URL must be a valid URL/);

    const badScheme = runIsolatedModule("./lib/auth.ts", {
      ...baseEnv,
      BETTER_AUTH_URL: "ftp://leadzen.example",
    });
    assert.notEqual(badScheme.status, 0);
    assert.match(badScheme.stderr, /BETTER_AUTH_URL must use http:\/\/ or https:\/\//);
  });

  it("fails clearly when Google OAuth credentials are missing", () => {
    const res = runIsolatedModule("./lib/auth.ts", {
      DATABASE_URL: "postgresql://user:pass@localhost:5432/testdb",
      BETTER_AUTH_SECRET: "a".repeat(32),
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
    });
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /Missing required environment variable: GOOGLE_CLIENT_ID/);
  });

  it("resolves canonical site URL cleanly in getSiteUrl()", () => {
    const prev = process.env.BETTER_AUTH_URL;
    try {
      process.env.BETTER_AUTH_URL = "https://leadzen.example/custom-path";
      assert.equal(getSiteUrl().origin, "https://leadzen.example");

      process.env.BETTER_AUTH_URL = "invalid-url";
      assert.equal(getSiteUrl().origin, "http://localhost:3000");

      delete process.env.BETTER_AUTH_URL;
      assert.equal(getSiteUrl().origin, "http://localhost:3000");
    } finally {
      if (prev === undefined) delete process.env.BETTER_AUTH_URL;
      else process.env.BETTER_AUTH_URL = prev;
    }
  });
});

void path;
