"use client";

import * as React from "react";
import Link from "next/link";

import "./globals.css";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  React.useEffect(() => {
    console.error("[app] Global error boundary caught an error", {
      digest: error?.digest,
    });
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <title>Something went wrong — LeadZen</title>
        <main className="shell flex flex-1 items-center justify-center py-16">
          <div className="w-full max-w-lg border border-ink/12 bg-mist p-8 sm:p-10">
            <p className="eyebrow text-moss">LeadZen</p>
            <h1 className="display mt-5 text-4xl text-forest sm:text-5xl">
              We hit an unexpected pause.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
              Please try reloading the page or return to the homepage.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => retry()}
                className="inline-flex h-12 items-center justify-center rounded-full bg-ink px-6 text-[13px] font-medium tracking-[0.12em] text-paper uppercase transition-colors hover:bg-forest"
              >
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex h-12 items-center justify-center rounded-full border border-ink/70 px-6 text-[13px] font-medium tracking-[0.12em] text-ink uppercase transition-colors hover:bg-ink hover:text-paper"
              >
                Back to home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
