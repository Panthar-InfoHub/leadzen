import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Logo, LogoMark } from "@/components/shared/logo";
import { getSafeCallbackUrl } from "@/lib/safe-redirect";
import { getServerSession } from "@/lib/session";
import { SITE } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `Sign in — ${SITE.name}`,
  description: `Sign in to your ${SITE.name} account with Google.`,
  robots: {
    index: false,
    follow: false,
  },
};

type LoginSearchParams = Promise<{
  callbackUrl?: string | string[];
  error?: string | string[];
}>;

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. You can try again whenever you're ready.",
  oauth_code_missing: "The Google authorization response was incomplete. Please try again.",
  state_mismatch: "Your sign-in session expired or did not match. Please try again.",
  unable_to_create_user: "We couldn't complete account setup right now. Please try again.",
};

function resolveErrorMessage(rawError: string | string[] | undefined): string | null {
  const code = Array.isArray(rawError) ? rawError[0] : rawError;
  if (!code) return null;
  return (
    OAUTH_ERROR_MESSAGES[code] ??
    "Authentication could not be completed. Please try signing in again."
  );
}

async function LoginCard({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  const resolvedParams = await searchParams;
  const rawCallbackUrl = Array.isArray(resolvedParams.callbackUrl)
    ? resolvedParams.callbackUrl[0]
    : resolvedParams.callbackUrl;
  const callbackUrl = getSafeCallbackUrl(rawCallbackUrl, "/dashboard");

  const session = await getServerSession();
  if (session) {
    redirect(callbackUrl);
  }

  const errorMessage = resolveErrorMessage(resolvedParams.error);

  return (
    <div className="w-full max-w-md border border-ink/12 bg-mist p-7 shadow-[0_24px_60px_-28px_rgba(38,51,40,0.28)] sm:p-10">
      <div className="flex items-center gap-2 text-moss">
        <LogoMark className="size-3.5" />
        <span className="eyebrow">Account access</span>
      </div>

      <h1 className="display mt-5 text-4xl text-forest sm:text-5xl">
        Welcome back.
      </h1>
      <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
        Sign in with your Google account to access your {SITE.name} workspace.
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="mt-6 border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-8">
        <GoogleSignInButton callbackUrl={callbackUrl} />
      </div>

      <div className="mt-8 flex items-start gap-2.5 border-t border-ink/10 pt-5 text-xs leading-relaxed text-ink/65">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-moss" aria-hidden="true" />
        <span>
          Protected by Google OAuth 2.0 and encrypted HttpOnly session cookies.
        </span>
      </div>
    </div>
  );
}

function LoginCardFallback() {
  return (
    <div className="w-full max-w-md border border-ink/12 bg-mist p-7 sm:p-10">
      <div className="h-3 w-28 animate-pulse rounded bg-ink/10" />
      <div className="mt-6 h-10 w-56 animate-pulse rounded bg-ink/10" />
      <div className="mt-4 h-4 w-full animate-pulse rounded bg-ink/10" />
      <div className="mt-8 h-12 w-full animate-pulse rounded-full bg-ink/15" />
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <header className="shell flex h-20 items-center justify-between lg:h-24">
        <Logo href="/" preload className="text-ink" />
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.14em] text-ink/75 uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>
      </header>

      <main className="shell flex flex-1 items-center justify-center py-12">
        <Suspense fallback={<LoginCardFallback />}>
          <LoginCard searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

