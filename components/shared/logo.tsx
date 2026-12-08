import Image from "next/image";

import logo from "@/public/logo.png";
import { SITE } from "@/lib/site-data";
import { cn } from "@/lib/utils";

export function LogoMark({
  className,
  outline = false,
}: {
  className?: string;
  outline?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 20 18"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <path
        d="M10 1.5 18.5 16.5H1.5Z"
        fill={outline ? "none" : "currentColor"}
        stroke="currentColor"
        strokeWidth={outline ? 1.4 : 0}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Circular LeadZen badge. The source PNG has no transparency (black corners),
 * so it's clipped to a circle and scaled slightly so the gold ring meets the edge.
 */
export function LogoBadge({
  className,
  preload = false,
}: {
  className?: string;
  preload?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-block size-11 shrink-0 overflow-hidden rounded-full shadow-[0_4px_14px_-6px_rgba(38,51,40,0.45)]",
        className
      )}
    >
      <Image
        src={logo}
        alt=""
        fill
        sizes="(min-width: 1024px) 56px, 48px"
        preload={preload}
        className="scale-[1.11] object-cover"
      />
    </span>
  );
}

export function Logo({
  className,
  badgeClassName,
  preload,
  href = "#top",
}: {
  className?: string;
  badgeClassName?: string;
  preload?: boolean;
  href?: string;
}) {
  return (
    <a
      href={href}
      aria-label={`${SITE.name} home`}
      className={cn(
        "inline-flex items-center gap-3 font-heading text-2xl tracking-[-0.03em]",
        className
      )}
    >
      <LogoBadge className={badgeClassName} preload={preload} />
      {SITE.name}
    </a>
  );
}
