import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { pool } from "@/lib/db";

if (typeof window !== "undefined") {
  throw new Error("lib/auth.ts must only be imported on the server.");
}

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}.`);
  }
  return value;
}

function getAuthSecret(): string {
  const secret = getRequiredEnv("BETTER_AUTH_SECRET");
  if (secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be at least 32 characters long."
    );
  }
  return secret;
}

function getAuthBaseUrl(): URL {
  const rawUrl = getRequiredEnv("BETTER_AUTH_URL");
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("BETTER_AUTH_URL must be a valid URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("BETTER_AUTH_URL must use http:// or https://.");
  }
  return parsed;
}

const secret = getAuthSecret();
const baseUrl = getAuthBaseUrl();
const googleClientId = getRequiredEnv("GOOGLE_CLIENT_ID");
const googleClientSecret = getRequiredEnv("GOOGLE_CLIENT_SECRET");

export const auth = betterAuth({
  appName: "LeadZen",
  database: pool,
  secret,
  baseURL: baseUrl.toString().replace(/\/$/, ""),
  trustedOrigins: [baseUrl.origin],
  emailAndPassword: {
    enabled: false,
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

