"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";

import { HeroActions } from "@/components/sections/hero/hero-actions";
import { HeroBackground } from "@/components/sections/hero/hero-background";
import { HeroStats } from "@/components/sections/hero/hero-stats";
import { ArrowLink } from "@/components/shared/arrow-link";
import { Badge } from "@/components/ui/badge";
import { SITE } from "@/lib/site-data";

const ease = [0.22, 1, 0.36, 1] as const;

function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

export function Hero() {
  const ref = React.useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  // Content drifts up a touch and fades as the hero scrolls away.
  const contentY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -80]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, reduce ? 1 : 0.25]);

  return (
    <section
      ref={ref}
      id="top"
      className="relative isolate flex min-h-svh flex-col overflow-hidden"
    >
      <HeroBackground targetRef={ref} />

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="shell relative flex flex-1 flex-col justify-center pt-28 pb-12 lg:pt-32"
      >
        <FadeUp>
          <Badge
            variant="outline"
            className="h-auto rounded-full border-ink/20 bg-paper/40 px-5 py-2 text-[11px] font-medium tracking-[0.3em] text-ink/80 uppercase backdrop-blur-sm"
          >
            {SITE.legalName}
          </Badge>
        </FadeUp>

        <FadeUp delay={0.1}>
          <h1 className="display mt-8 max-w-[11ch] text-[clamp(3.25rem,6.2vw,6.5rem)] text-ink lg:max-w-none">
            A calmer way to find <br className="hidden lg:inline" />
            your next right step.
          </h1>
        </FadeUp>

        <FadeUp delay={0.2}>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink/80 sm:text-[22px] sm:leading-[1.6]">
            Explore essential services, compare your options, and move forward
            with confidence.
          </p>
        </FadeUp>

        <FadeUp delay={0.3}>
          <HeroActions className="mt-10" />
        </FadeUp>

        <FadeUp delay={0.4}>
          <ArrowLink href="#services" className="mt-10 font-semibold text-ink">
            Explore all services
          </ArrowLink>
        </FadeUp>
      </motion.div>

      <div className="shell relative flex items-end justify-between gap-6 pb-6">
        <HeroStats />
        <a
          href="#intro"
          className="hidden items-center gap-4 pb-1 text-[12px] tracking-[0.22em] text-paper/90 uppercase lg:flex"
        >
          Scroll to explore
          <span className="relative h-px w-16 overflow-hidden bg-paper/30">
            <motion.span
              className="absolute inset-y-0 left-0 w-1/2 bg-paper"
              animate={reduce ? undefined : { x: ["-100%", "200%"] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
        </a>
      </div>
    </section>
  );
}
