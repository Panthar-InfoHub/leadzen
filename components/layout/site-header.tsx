"use client";

import * as React from "react";
import { useMotionValueEvent, useScroll } from "motion/react";

import { AuthNavControl } from "@/components/auth/auth-nav-control";
import { MobileNav } from "@/components/layout/mobile-nav";
import { navLinkClass } from "@/components/layout/nav-styles";
import { ServicesMenu } from "@/components/layout/services-menu";
import { Logo } from "@/components/shared/logo";
import { QuoteButton } from "@/components/shared/quote-button";
import { NAV_LINKS } from "@/lib/site-data";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = React.useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-500",
        scrolled
          ? "bg-paper/90 shadow-[0_1px_0_rgba(38,51,40,0.08),0_8px_24px_-16px_rgba(38,51,40,0.25)] backdrop-blur-md"
          : "bg-transparent"
      )}
    >
      <div className="shell grid h-20 grid-cols-[1fr_auto_1fr] items-center lg:h-[104px]">
        {/* Left: primary nav (desktop) */}
        <nav aria-label="Primary" className="hidden items-center gap-10 lg:flex">
          <ServicesMenu />
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className={navLinkClass}>
              {link.label}
            </a>
          ))}
        </nav>

        {/* Center logo (left-aligned on mobile) */}
        <Logo
          preload
          badgeClassName="lg:size-12"
          className="col-start-1 justify-self-start text-ink lg:col-start-2 lg:justify-self-center"
        />

        {/* Right: Auth entry + CTA + mobile trigger */}
        <div className="col-start-3 flex items-center justify-end gap-4 sm:gap-6">
          <AuthNavControl />
          <QuoteButton
            variant="brand"
            size="pill-sm"
            className="hidden shadow-none sm:inline-flex"
          >
            Find your match
          </QuoteButton>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
