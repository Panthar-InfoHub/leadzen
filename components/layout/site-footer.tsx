import { ArrowUpRight } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { SITE } from "@/lib/site-data";

export function SiteFooter() {
  return (
    <footer className="bg-forest-deep text-paper">
      <div className="shell grid items-center gap-8 py-14 md:grid-cols-3">
        <Logo badgeClassName="size-14 ring-1 ring-gold/40" className="text-paper" />
        <p className="max-w-sm text-[15px] leading-relaxed text-paper/75 md:justify-self-center">
          {SITE.tagline}
        </p>
        <a
          href="#top"
          className="group inline-flex items-center gap-2 text-[13px] tracking-[0.16em] uppercase md:justify-self-end"
        >
          Back to top
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      </div>
      <div className="border-t border-paper/10">
        <p className="shell py-6 text-xs text-paper/45">
          © {SITE.copyrightYear} {SITE.legalName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
