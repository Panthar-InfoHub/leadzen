"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";

import { useLead } from "@/components/providers/lead-provider";
import type { Service } from "@/lib/site-data";

/**
 * A service tile. On hover/focus it lifts into a cream card (as in the
 * reference design); clicking anywhere opens that service's quote form.
 */
export function ServiceCard({ service }: { service: Service }) {
  const { openQuote } = useLead();

  return (
    <button
      type="button"
      onClick={() => openQuote(service.id)}
      aria-label={`Get a ${service.title} quote`}
      className="group relative flex min-h-[420px] w-full flex-col p-6 text-left text-paper outline-none transition-[background-color,color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-10 hover:-translate-y-2 hover:bg-linen hover:text-ink hover:shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] focus-visible:z-10 focus-visible:-translate-y-2 focus-visible:bg-linen focus-visible:text-ink sm:min-h-[460px] sm:p-8 lg:p-9"
    >
      {/* Top row: number · badge · arrow */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] tracking-[0.1em] opacity-70">
          {service.number}
        </span>
        <span className="rounded-full bg-paper/10 px-3 py-1 text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors duration-500 group-hover:bg-ink/8 group-focus-visible:bg-ink/8">
          {service.badge}
        </span>
        <ArrowUpRight className="size-5 opacity-70 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>

      {/* Body sits low in the card */}
      <div className="mt-auto pt-16">
        <p className="eyebrow opacity-75">{service.category}</p>
        <h3 className="mt-5 font-heading text-[clamp(2.1rem,2.6vw,2.75rem)] leading-none tracking-[-0.045em]">
          {service.title}
        </h3>
        <p className="mt-6 max-w-[30ch] text-[17px] leading-relaxed opacity-80">
          {service.description}
        </p>
        <span className="mt-10 inline-flex items-center gap-3 border-b border-current/60 pb-2.5 text-[13px] font-semibold tracking-[0.14em] uppercase">
          Get a quote
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
    </button>
  );
}
