"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";

import { Logo, LogoMark } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  React.useEffect(() => {
    // Log only the opaque digest (when present) to avoid exposing internal details.
    console.error("[app] Route error boundary caught an error", {
      digest: error?.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <header className="shell flex h-20 items-center justify-between lg:h-24">
        <Logo href="/" className="text-ink" />
      </header>

      <main className="shell flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-lg border border-ink/12 bg-mist p-7 sm:p-10">
          <div className="flex items-center gap-2 text-moss">
            <LogoMark className="size-3.5" />
            <span className="eyebrow">Something went wrong</span>
          </div>

          <h1 className="display mt-5 text-4xl text-forest sm:text-5xl">
            We hit an unexpected pause.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
            An unexpected error prevented this page from loading. You can try
            again or return to the homepage.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="brand"
              size="pill"
              onClick={() => retry()}
            >
              <RotateCcw aria-hidden="true" />
              Try again
            </Button>
            <Button
              variant="brand-outline"
              size="pill"
              nativeButton={false}
              render={<Link href="/" />}
            >
              <ArrowLeft aria-hidden="true" />
              Back to home
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

