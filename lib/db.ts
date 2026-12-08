import { Pool } from "pg";

if (typeof window !== "undefined") {
  throw new Error("lib/db.ts must only be imported on the server.");
}

const globalForDb = globalThis as unknown as {
  __leadzenPgPool?: Pool;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "Missing required environment variable: DATABASE_URL. Configure a Neon pooled PostgreSQL connection string."
    );
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    // 10s allows Neon serverless compute branches time to wake from auto-suspend.
    connectionTimeoutMillis: 10_000,
  });

  pool.on("error", (err) => {
    // Log only the message to avoid ever exposing connection strings or credentials.
    console.error("[db] Unexpected PostgreSQL pool error:", err.message);
  });

  return pool;
}

export const pool: Pool = globalForDb.__leadzenPgPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__leadzenPgPool = pool;
}

