import * as React from "react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** Small uppercase text link with an arrow and optional underline. */
export const arrowLinkClass =
  "group/arrow inline-flex items-center gap-3 text-[13px] font-medium tracking-[0.14em] uppercase transition-colors";

export function ArrowLink({
  href,
  children,
  underline = false,
  className,
}: {
  href: string;
  children: React.ReactNode;
  underline?: boolean;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        arrowLinkClass,
        underline && "border-b border-current/60 pb-2.5",
        className
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform duration-300 group-hover/arrow:translate-x-1" />
    </a>
  );
}
