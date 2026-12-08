import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);
const { createJiti } = require("jiti");
const jiti = createJiti(path.join(process.cwd(), "package.json"), {
  alias: { "@": process.cwd() },
});

const { NextRequest } = jiti("next/server") as typeof import("next/server");
const { proxy } = jiti("../proxy.ts") as typeof import("../proxy.ts");

describe("proxy.ts & auth configuration", () => {
  it("redirects unauthenticated /dashboard requests to /login with safe callbackUrl", () => {
    const req = new NextRequest("http://localhost:3000/dashboard?tab=account");
    const res = proxy(req);

    assert.equal(res.status, 307);
    const location = res.headers.get("location");
    assert.ok(location);
    const target = new URL(location);
    assert.equal(target.pathname, "/login");
    assert.equal(target.searchParams.get("callbackUrl"), "/dashboard?tab=account");
  });

  it("passes requests with a session cookie to server-side verification", () => {
    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: {
        cookie: "better-auth.session_token=forged-or-real-token",
      },
    });
    const res = proxy(req);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-middleware-next"), "1");
  });

  it("configures Better Auth for Google OAuth only with email/password disabled", () => {
    const prevEnv = { ...process.env };
    try {
      process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/testdb";
      process.env.BETTER_AUTH_SECRET = "TestSecret_9Xk2Mp8Qr4Vz7Wn1Yc6Jb";
      process.env.BETTER_AUTH_URL = "https://leadzen.example";
      process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
      process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";

      const isolatedJiti = createJiti(path.join(process.cwd(), "package.json"), {
        alias: { "@": process.cwd() },
        moduleCache: false,
      });
      const { auth } = isolatedJiti("../lib/auth.ts") as typeof import("../lib/auth.ts");
      assert.equal(auth.options.emailAndPassword?.enabled, false);
      assert.ok(auth.options.socialProviders?.google);
      assert.deepEqual(auth.options.trustedOrigins, ["https://leadzen.example"]);
    } finally {
      process.env = prevEnv;
    }
  });
});
