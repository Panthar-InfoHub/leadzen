"use client";

import Link from "next/link";
import { UserCheck } from "lucide-react";

import { navLinkClass } from "@/components/layout/nav-styles";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function AuthNavControl({ className }: { className?: string }) {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "hidden h-4 w-16 animate-pulse rounded-full bg-ink/10 sm:inline-block",
          className
        )}
      />
    );
  }

  if (session?.user) {
    return (
      <Link
        href="/dashboard"
        className={cn(
          navLinkClass,
          "hidden items-center gap-1.5 sm:inline-flex",
          className
        )}
      >
        <UserCheck className="size-3.5 text-moss" aria-hidden="true" />
        <span>Dashboard</span>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className={cn(navLinkClass, "hidden sm:inline-flex", className)}
    >
      Sign in
    </Link>
  );
}

