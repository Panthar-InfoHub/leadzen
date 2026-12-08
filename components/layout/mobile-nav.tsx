"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu } from "lucide-react";

import { useLead } from "@/components/providers/lead-provider";
import { useSession } from "@/lib/auth-client";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NAV_LINKS, SERVICES } from "@/lib/site-data";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const { openQuote } = useLead();
  const { data: session, isPending } = useSession();

  function pickService(id?: string) {
    setOpen(false);
    openQuote(id);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full text-ink hover:bg-ink/5 lg:hidden"
          />
        }
      >
        <Menu className="size-5" />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full gap-0 border-l-0 bg-paper p-0 data-[side=right]:sm:max-w-md"
      >
        <div className="flex h-20 items-center border-b border-ink/10 px-6">
          <Logo className="text-ink" />
        </div>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">
          Browse services and site sections
        </SheetDescription>

        <div className="flex-1 overflow-y-auto px-6 py-8">
          <p className="eyebrow mb-4 text-ink/50">Services</p>
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => pickService(s.id)}
                  className="group flex w-full items-center gap-4 py-3.5 text-left"
                >
                  <span className="w-6 text-[11px] tracking-[0.1em] text-ink/45">
                    {s.number}
                  </span>
                  <span className="flex-1 font-heading text-xl tracking-[-0.03em] text-ink">
                    {s.title}
                  </span>
                  <ArrowUpRight className="size-4 text-ink/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>

          <nav aria-label="Mobile" className="mt-8 flex flex-col gap-5">
            {NAV_LINKS.map((link) => (
              <SheetClose
                key={link.href}
                render={<a href={link.href} />}
                nativeButton={false}
                className="eyebrow text-sm text-ink"
              >
                {link.label}
              </SheetClose>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-ink/10 p-6">
          {!isPending && (
            <Button
              variant="brand-outline"
              size="pill"
              className="w-full"
              nativeButton={false}
              render={
                <Link
                  href={session?.user ? "/dashboard" : "/login"}
                  onClick={() => setOpen(false)}
                />
              }
            >
              {session?.user ? "Dashboard" : "Sign in"}
            </Button>
          )}
          <Button
            variant="brand"
            size="pill"
            className="w-full"
            onClick={() => pickService()}
          >
            Find your match
            <ArrowRight />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
