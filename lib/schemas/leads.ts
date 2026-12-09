import { z } from "zod";

import { SERVICES } from "@/lib/site-data";

const SERVICE_IDS = SERVICES.map((s) => s.id) as [string, ...string[]];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ZIP_RE = /^\d{5}(-\d{4})?$/;

export function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeCompanyKey(value: string): string {
  return collapseWhitespace(value).toLowerCase();
}

/**
 * Normalizes a 10-digit or 11-digit (leading 1) US phone input to E.164 (`+1XXXXXXXXXX`).
 * Returns `null` when the input does not represent a valid US 10-digit number.
 */
export function normalizeUsPhoneToE164(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  return null;
}

const verticalSchema = z.enum(SERVICE_IDS, {
  error: "Choose a valid service.",
});

const fullNameSchema = z
  .string({ error: "Full name is required." })
  .transform(collapseWhitespace)
  .pipe(
    z
      .string()
      .min(1, { error: "Full name is required." })
      .max(120, { error: "Full name must be 120 characters or fewer." })
  );

const emailSchema = z
  .string({ error: "Email is required." })
  .trim()
  .min(1, { error: "Email is required." })
  .max(254, { error: "Email must be 254 characters or fewer." })
  .refine((val) => EMAIL_RE.test(val), {
    error: "Enter a valid email address.",
  });

const phoneSchema = z
  .string({ error: "Phone is required." })
  .trim()
  .min(1, { error: "Phone is required." })
  .max(32, { error: "Enter a valid 10-digit US phone number." })
  .transform((val, ctx) => {
    const e164 = normalizeUsPhoneToE164(val);
    if (!e164) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid 10-digit US phone number.",
      });
      return z.NEVER;
    }
    return e164;
  });

const optionalTextSchema = (maxLen: number, label: string) =>
  z
    .string()
    .max(maxLen, { error: `${label} must be ${maxLen} characters or fewer.` })
    .optional()
    .transform((val) => {
      if (typeof val !== "string") return null;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    });

const consentAcceptedSchema = z.literal(true, {
  error: "Please confirm your consent to continue.",
});

const honeypotSchema = z.string().max(200).optional();

export const quoteSubmissionSchema = z.strictObject({
  service: verticalSchema,
  name: fullNameSchema,
  email: emailSchema,
  phone: phoneSchema,
  zip: z
    .string({ error: "ZIP code is required." })
    .trim()
    .min(1, { error: "ZIP code is required." })
    .max(10, { error: "Enter a valid 5-digit ZIP code." })
    .refine((val) => ZIP_RE.test(val), {
      error: "Enter a valid 5-digit ZIP code.",
    }),
  details: optionalTextSchema(2000, "Additional details"),
  consentAccepted: consentAcceptedSchema,
  website: honeypotSchema,
});

export const partnerSubmissionSchema = z.strictObject({
  role: z.enum(["buyer", "publisher"], {
    error: "Select either buyer or publisher.",
  }),
  vertical: verticalSchema,
  name: fullNameSchema,
  company: z
    .string({ error: "Company is required." })
    .transform(collapseWhitespace)
    .pipe(
      z
        .string()
        .min(1, { error: "Company is required." })
        .max(160, { error: "Company must be 160 characters or fewer." })
    ),
  email: emailSchema,
  phone: phoneSchema,
  message: optionalTextSchema(2000, "Message"),
  consentAccepted: consentAcceptedSchema,
  website: honeypotSchema,
});

export type QuoteSubmissionInput = z.output<typeof quoteSubmissionSchema>;
export type PartnerSubmissionInput = z.output<typeof partnerSubmissionSchema>;

