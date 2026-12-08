"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { ArrowRight } from "lucide-react";

import { useLead } from "@/components/providers/lead-provider";

/** Sticky "Find your match" pill that appears once the hero is scrolled past. */
export function FloatingCta() {
  const { openQuote } = useLead();
  const { scrollY } = useScroll();
  const reduce = useReducedMotion();
  const [visible, setVisible] = React.useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    setVisible(y > window.innerHeight * 0.7);
  });

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={() => openQuote()}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          transition={
            reduce
              ? { duration: 0.01 }
              : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
          }
          className="group fixed right-4 bottom-4 z-30 inline-flex h-12 items-center gap-3 rounded-full bg-ink px-6 text-[13px] font-semibold tracking-[0.12em] text-paper uppercase shadow-[0_18px_40px_-14px_rgba(20,28,22,0.7)] ring-1 ring-paper/20 transition-colors hover:bg-forest sm:right-8 sm:bottom-8"
        >
          <span className="relative flex size-2">
            {!reduce && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold opacity-60" />
            )}
            <span className="relative inline-flex size-2 rounded-full bg-gold" />
          </span>
          Find your match
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
