import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

if (fs.existsSync(".env")) process.loadEnvFile(".env");
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");

const args = process.argv.slice(2);
const confirmArg = args.find((a) => a.startsWith("--confirm-branch="));
const confirmedBranch =
  confirmArg?.slice("--confirm-branch=".length).trim() ||
  process.env.NEON_DEV_BRANCH_ID?.trim() ||
  "";

const connectionString = process.env.DATABASE_URL_UNPOOLED?.trim();
if (!connectionString) {
  console.error(
    "Missing DATABASE_URL_UNPOOLED. Use the Neon direct (unpooled) connection string for migrations."
  );
  process.exit(1);
}

const migrationsDir = path.join(process.cwd(), "migrations");

async function main() {
  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 10_000,
  });

  try {
    const info = await pool.query(`
      SELECT
        current_database() AS db_name,
        current_schema() AS schema_name,
        current_setting('neon.branch_id', true) AS neon_branch_id
    `);
    const { db_name, schema_name, neon_branch_id } = info.rows[0];

    console.log("Target PostgreSQL:", {
      database: db_name,
      schema: schema_name,
      neonBranchId: neon_branch_id ?? "unknown",
    });

    if (!neon_branch_id) {
      console.error(
        "Refusing to run migration: neon.branch_id could not be verified on this connection."
      );
      process.exit(1);
    }

    if (!confirmedBranch || confirmedBranch !== neon_branch_id) {
      console.error(
        `Refusing to run migration: target Neon branch (${neon_branch_id}) does not match confirmed development branch (${confirmedBranch || "none"}). Pass --confirm-branch=${neon_branch_id} or set NEON_DEV_BRANCH_ID=${neon_branch_id} after verifying it is your development branch.`
      );
      process.exit(1);
    }

    const existingTables = await pool.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
    );
    const tableNames = existingTables.rows.map((r) => r.tablename);
    for (const requiredAuthTable of ["user", "session", "account", "verification"]) {
      if (!tableNames.includes(requiredAuthTable)) {
        console.error(
          `Missing Better Auth table "${requiredAuthTable}". Run Better Auth migrations first before applying app schema migrations.`
        );
        process.exit(1);
      }
    }

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    if (files.length === 0) {
      console.log("No SQL migration files found.");
      return;
    }

    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          id TEXT PRIMARY KEY,
          checksum TEXT NOT NULL,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        const checksum = crypto.createHash("sha256").update(sql).digest("hex");

        const existing = await client.query(
          `SELECT checksum FROM schema_migrations WHERE id = $1`,
          [file]
        );

        if (existing.rows.length > 0) {
          if (existing.rows[0].checksum !== checksum) {
            throw new Error(
              `Checksum mismatch for already-applied migration ${file}. Refusing to alter applied migration history.`
            );
          }
          console.log(`Skipping already applied migration: ${file}`);
          continue;
        }

        console.log(`Applying migration: ${file}`);
        await client.query("BEGIN");
        try {
          await client.query(sql);
          await client.query(
            `INSERT INTO schema_migrations (id, checksum) VALUES ($1, $2)`,
            [file, checksum]
          );
          await client.query("COMMIT");
          console.log(`Applied migration: ${file}`);
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        }
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err instanceof Error ? err.message : "Unknown error");
  process.exit(1);
});
