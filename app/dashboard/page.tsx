import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail, ShieldCheck } from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Logo, LogoMark } from "@/components/shared/logo";
import { getServerSession } from "@/lib/session";
import { SITE } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `Dashboard — ${SITE.name}`,
  description: `Manage your authenticated ${SITE.name} account.`,
  robots: {
    index: false,
    follow: false,
  },
};

function getInitials(name: string | null | undefined): string {
  if (!name) return "LZ";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LZ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function DashboardContent() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const { user, session: activeSession } = session;
  const expiresLabel = new Date(activeSession.expiresAt).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="border border-ink/12 bg-mist p-7 sm:p-10">
        <div className="flex items-center gap-2 text-moss">
          <LogoMark className="size-3.5" />
          <span className="eyebrow">Authenticated account</span>
        </div>

        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || "Google profile avatar"}
                width={64}
                height={64}
                className="size-16 rounded-full border border-ink/15 object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex size-16 items-center justify-center rounded-full bg-forest font-heading text-xl text-paper"
              >
                {getInitials(user.name)}
              </div>
            )}

            <div>
              <h1 className="display text-3xl text-forest sm:text-4xl">
                {user.name || "LeadZen Member"}
              </h1>
              <p className="mt-2 inline-flex items-center gap-2 text-sm text-ink/75">
                <Mail className="size-4 text-moss" aria-hidden="true" />
                <span>{user.email}</span>
              </p>
            </div>
          </div>

          <SignOutButton redirectTo="/login" className="self-start sm:self-center" />
        </div>

        <dl className="mt-8 grid gap-4 border-t border-ink/10 pt-6 sm:grid-cols-2">
          <div className="border border-ink/10 bg-paper p-4">
            <dt className="eyebrow text-ink/55">Sign-in provider</dt>
            <dd className="mt-2 flex items-center gap-2 text-sm font-medium text-ink">
              <ShieldCheck className="size-4 text-moss" aria-hidden="true" />
              Google OAuth
            </dd>
          </div>
          <div className="border border-ink/10 bg-paper p-4">
            <dt className="eyebrow text-ink/55">Session expires</dt>
            <dd className="mt-2 text-sm font-medium text-ink">{expiresLabel}</dd>
          </div>
        </dl>
      </section>

      <aside className="flex flex-col justify-between border border-ink/12 bg-forest p-7 text-paper sm:p-10">
        <div>
          <p className="eyebrow text-paper/70">{SITE.name} portal</p>
          <h2 className="display mt-4 text-3xl sm:text-4xl">
            Explore services at your own pace.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-paper/75">
            Your account session is active. Return to the main site to compare
            service categories or submit a quote or partner inquiry.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-paper/12 pt-6">
          <Link
            href="/#services"
            className="group inline-flex items-center justify-between border border-paper/20 px-4 py-3 text-[13px] font-medium tracking-[0.14em] uppercase transition-colors hover:bg-paper hover:text-ink"
          >
            <span>Browse services</span>
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <Link
            href="/#partners"
            className="group inline-flex items-center justify-between border border-paper/20 px-4 py-3 text-[13px] font-medium tracking-[0.14em] uppercase transition-colors hover:bg-paper hover:text-ink"
          >
            <span>Partner inquiries</span>
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </aside>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="border border-ink/12 bg-mist p-7 sm:p-10">
        <div className="h-3 w-36 animate-pulse rounded bg-ink/10" />
        <div className="mt-6 flex items-center gap-5">
          <div className="size-16 animate-pulse rounded-full bg-ink/10" />
          <div className="space-y-3">
            <div className="h-8 w-48 animate-pulse rounded bg-ink/10" />
            <div className="h-4 w-56 animate-pulse rounded bg-ink/10" />
          </div>
        </div>
      </div>
      <div className="h-64 animate-pulse border border-ink/12 bg-forest/90" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <header className="shell flex h-20 items-center justify-between border-b border-ink/10 lg:h-24">
        <Logo href="/" preload className="text-ink" />
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.14em] text-ink/75 uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>
      </header>

      <main className="shell flex-1 py-12 sm:py-16">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}

