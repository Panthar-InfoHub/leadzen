import fs from "node:fs";
import { spawnSync } from "node:child_process";

// Load .env first, then .env.local (Next.js precedence) if present.
if (fs.existsSync(".env")) process.loadEnvFile(".env");
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

const unpooledUrl = process.env.DATABASE_URL_UNPOOLED?.trim();
if (!unpooledUrl) {
  console.error(
    "Missing DATABASE_URL_UNPOOLED. Neon schema migrations require the direct (unpooled) PostgreSQL connection string."
  );
  process.exit(1);
}

const args = [
  "--yes",
  "auth@latest",
  "migrate",
  "--config",
  "./lib/auth.ts",
  ...process.argv.slice(2),
];

const result = spawnSync("npx", args, {
  env: {
    ...process.env,
    DATABASE_URL: unpooledUrl,
  },
  stdio: "inherit",
});

process.exit(result.status ?? 1);

