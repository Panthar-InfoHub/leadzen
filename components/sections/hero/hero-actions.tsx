"use client";

import { ArrowRight } from "lucide-react";

import { useLead } from "@/components/providers/lead-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Buyer / publisher entry points that jump to the partner form. */
export function HeroActions({ className }: { className?: string }) {
  const { goToPartners } = useLead();

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <Button
        variant="brand"
        size="pill"
        onClick={() => goToPartners("buyer")}
        className="group"
      >
        I&apos;m a buyer
        <ArrowRight className="transition-transform group-hover:translate-x-1" />
      </Button>
      <Button
        variant="brand-outline"
        size="pill"
        onClick={() => goToPartners("publisher")}
        className="group"
      >
        I&apos;m a publisher
        <ArrowRight className="transition-transform group-hover:translate-x-1" />
      </Button>
    </div>
  );
}
