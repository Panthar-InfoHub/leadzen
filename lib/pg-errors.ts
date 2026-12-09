if (typeof window !== "undefined") {
  throw new Error("lib/pg-errors.ts must only be imported on the server.");
}

type PgErrorLike = {
  name?: string;
  code?: string;
  constraint?: string;
  table?: string;
  column?: string;
  schema?: string;
};

export class LeadPersistenceError extends Error {
  readonly stage: string;
  readonly causeError: unknown;

  constructor(stage: string, causeError: unknown) {
    super(`Lead persistence failed at stage: ${stage}`);
    this.name = "LeadPersistenceError";
    this.stage = stage;
    this.causeError = causeError;
  }
}

/**
 * Extracts only non-PII PostgreSQL diagnostic metadata (never message/detail/params).
 */
export function extractSafePgErrorMetadata(
  err: unknown,
  stage: string
): Record<string, string | undefined> {
  if (err instanceof LeadPersistenceError) {
    return extractSafePgErrorMetadata(err.causeError, err.stage);
  }
  const pgErr = (typeof err === "object" && err !== null ? err : {}) as PgErrorLike;
  return {
    stage,
    errorName: err instanceof Error ? err.name : typeof err,
    code: typeof pgErr.code === "string" ? pgErr.code : undefined,
    constraint: typeof pgErr.constraint === "string" ? pgErr.constraint : undefined,
    table: typeof pgErr.table === "string" ? pgErr.table : undefined,
    column: typeof pgErr.column === "string" ? pgErr.column : undefined,
    schema: typeof pgErr.schema === "string" ? pgErr.schema : undefined,
  };
}

