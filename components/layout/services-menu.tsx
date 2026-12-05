"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";

import { useLead } from "@/components/providers/lead-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SERVICES } from "@/lib/site-data";
import { navLinkClass } from "@/components/layout/nav-styles";

export function ServicesMenu() {
  const { openQuote } = useLead();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        openOnHover
        delay={80}
        className={`${navLinkClass} group/svc inline-flex items-center gap-1.5 outline-none`}
      >
        Services
        <ChevronDown className="size-3.5 transition-transform duration-300 group-data-popup-open/svc:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        sideOffset={14}
        className="w-80 rounded-none border-0 bg-paper p-2 shadow-[0_24px_60px_-24px_rgba(38,51,40,0.45)] ring-1 ring-ink/10"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="eyebrow px-3 pt-2 pb-2 text-ink/50">
            Where can we help?
          </DropdownMenuLabel>
          {SERVICES.map((service) => (
            <DropdownMenuItem
              key={service.id}
              onClick={() => openQuote(service.id)}
              className="group/item flex items-center gap-4 rounded-none px-3 py-2.5 focus:bg-stone"
            >
              <span className="w-5 text-[11px] tracking-[0.1em] text-ink/45">
                {service.number}
              </span>
              <span className="flex-1">
                <span className="block font-heading text-[17px] tracking-[-0.02em] text-ink">
                  {service.title}
                </span>
                <span className="block text-[11px] tracking-[0.12em] text-ink/50 uppercase">
                  {service.category}
                </span>
              </span>
              <ArrowUpRight className="size-4 text-ink/40 transition-transform group-focus/item:translate-x-0.5 group-focus/item:-translate-y-0.5 group-focus/item:text-ink" />
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="my-2 bg-ink/10" />
        <DropdownMenuItem
          render={<a href="#services" />}
          className="eyebrow rounded-none px-3 py-2.5 text-ink focus:bg-stone"
        >
          Explore all services →
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
