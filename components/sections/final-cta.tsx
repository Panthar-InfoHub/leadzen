"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ArrowRight } from "lucide-react";

import { QuoteButton } from "@/components/shared/quote-button";
import { Reveal } from "@/components/shared/reveal";

// Outer bands are lighter; the innermost disc matches the section colour,
// echoing the reference's concentric arcs.
const RINGS = [
  { size: "min(150vw,1800px)", fill: "rgba(255,255,255,0.045)", speed: 0.1 },
  { size: "min(128vw,1560px)", fill: "rgba(255,255,255,0.05)", speed: 0.07 },
  { size: "min(106vw,1300px)", fill: "var(--lz-moss)", speed: 0.04 },
];

/** Closing call-to-action with concentric rings that breathe on scroll. */
export function FinalCta() {
  const ref = React.useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-moss py-32 text-paper sm:py-40 lg:py-48"
    >
      {RINGS.map((ring, i) => (
        <Ring
          key={i}
          progress={scrollYProgress}
          reduce={!!reduce}
          {...ring}
        />
      ))}

      <div className="shell relative text-center">
        <Reveal>
          <p className="eyebrow text-paper/70">Ready when you are</p>
          <h2 className="display mx-auto mt-6 max-w-[14ch] text-[clamp(2.75rem,5.5vw,5.25rem)]">
            Find a clearer way forward.
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-lg leading-relaxed text-paper/80 sm:text-[22px] sm:leading-[1.6]">
            Choose a service, answer a few relevant questions, then use the
            restored quote flow to request help.
          </p>
          <QuoteButton variant="cream" size="pill" className="group mt-12">
            Find your match
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </QuoteButton>
        </Reveal>
      </div>
    </section>
  );
}

function Ring({
  size,
  fill,
  speed,
  progress,
  reduce,
}: {
  size: string;
  fill: string;
  speed: number;
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  reduce: boolean;
}) {
  const scale = useTransform(
    progress,
    [0, 1],
    reduce ? [1, 1] : [1 - speed, 1 + speed]
  );

  return (
    <motion.div
      aria-hidden="true"
      style={{ width: size, height: size, scale, background: fill }}
      className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-paper/12"
    />
  );
}
