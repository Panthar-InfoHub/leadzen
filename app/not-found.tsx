import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { Logo, LogoMark } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <header className="shell flex h-20 items-center justify-between lg:h-24">
        <Logo href="/" className="text-ink" />
      </header>

      <main className="shell flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-lg border border-ink/12 bg-mist p-7 sm:p-10">
          <div className="flex items-center gap-2 text-moss">
            <LogoMark className="size-3.5" />
            <span className="eyebrow">404 — Page not found</span>
          </div>

          <h1 className="display mt-5 text-4xl text-forest sm:text-5xl">
            This path isn&rsquo;t here.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
            The page you requested could not be found. Return home or browse
            available services.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              variant="brand"
              size="pill"
              nativeButton={false}
              render={<Link href="/" />}
            >
              <ArrowLeft aria-hidden="true" />
              Back to home
            </Button>
            <Button
              variant="brand-outline"
              size="pill"
              nativeButton={false}
              render={<Link href="/#services" />}
            >
              Browse services
              <ArrowUpRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

