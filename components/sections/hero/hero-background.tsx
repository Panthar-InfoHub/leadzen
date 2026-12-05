"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

/**
 * Watercolor-paper backdrop for the hero: grain texture, a soft sage wash,
 * fine line art, and layered hills. Each layer drifts at a different rate
 * as the user scrolls, producing a gentle parallax.
 */
export function HeroBackground({
  targetRef,
}: {
  targetRef: React.RefObject<HTMLElement | null>;
}) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });
  // Smooth the raw scroll value so motion feels soft rather than mechanical.
  const progress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 24,
    mass: 0.4,
  });

  const range = (to: number) => (reduce ? [0, 0] : [0, to]);

  const washY = useTransform(progress, [0, 1], range(-120));
  const washScale = useTransform(progress, [0, 1], reduce ? [1, 1] : [1, 1.15]);
  const linesY = useTransform(progress, [0, 1], range(-70));
  const linesRotate = useTransform(progress, [0, 1], range(-6));
  const hillBackY = useTransform(progress, [0, 1], range(60));
  const hillFrontY = useTransform(progress, [0, 1], range(130));
  const hillFrontX = useTransform(progress, [0, 1], range(-40));

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Base paper tone: warm cream fading to sage on the right */}
      <div className="absolute inset-0 bg-[linear-gradient(100deg,#f5f0e7_0%,#f3eee4_42%,#e9eadf_72%,#dfe4d6_100%)]" />

      {/* Soft sage wash, top right */}
      <motion.div
        style={{ y: washY, scale: washScale }}
        className="absolute -top-[20%] -right-[15%] h-[85%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgba(165,180,150,0.55),rgba(190,200,175,0.25)_55%,transparent)] blur-2xl"
      />
      <motion.div
        style={{ y: washY }}
        className="absolute top-[35%] right-[18%] h-[40%] w-[30%] rounded-full bg-[radial-gradient(closest-side,rgba(255,250,240,0.7),transparent)] blur-2xl"
      />

      {/* Fine line art */}
      <motion.svg
        style={{ y: linesY, rotate: linesRotate }}
        viewBox="0 0 900 700"
        fill="none"
        className="absolute top-[42%] right-[-8%] hidden w-[62%] max-w-[1100px] origin-center md:block"
      >
        <motion.ellipse
          cx="400"
          cy="80"
          rx="205"
          ry="38"
          stroke="rgba(120,104,80,0.28)"
          strokeWidth="1"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.4, delay: 0.4, ease: "easeInOut" }}
        />
        <motion.path
          d="M134 10C110 160 240 300 520 360C700 398 860 400 900 398"
          stroke="rgba(120,104,80,0.3)"
          strokeWidth="1"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.8, delay: 0.7, ease: "easeInOut" }}
        />
        <motion.path
          d="M120 700C90 560 160 470 330 430"
          stroke="rgba(120,104,80,0.22)"
          strokeWidth="1"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.2, delay: 1, ease: "easeInOut" }}
        />
      </motion.svg>

      {/* Back hill */}
      <motion.svg
        style={{ y: hillBackY }}
        viewBox="0 0 800 320"
        preserveAspectRatio="none"
        className="absolute right-0 bottom-0 h-[34%] overflow-visible w-[62%] md:w-[48%]"
      >
        <defs>
          <linearGradient id="hill-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a3ae92" stopOpacity="0.55" />
            <stop offset="1" stopColor="#8b977a" stopOpacity="0.75" />
          </linearGradient>
        </defs>
        <path
          d="M0 320C120 300 220 250 340 200C470 145 600 120 800 70V380H0Z"
          fill="url(#hill-back)"
          filter="url(#watercolor)"
        />
      </motion.svg>

      {/* Front hill */}
      <motion.svg
        style={{ y: hillFrontY, x: hillFrontX }}
        viewBox="0 0 800 300"
        preserveAspectRatio="none"
        className="absolute -right-20 -bottom-2 h-[26%] overflow-visible w-[55%] md:w-[42%]"
      >
        <defs>
          <linearGradient id="hill-front" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7b8a6a" />
            <stop offset="0.6" stopColor="#5f6f50" />
            <stop offset="1" stopColor="#4b5a40" />
          </linearGradient>
        </defs>
        <path
          d="M0 300C110 290 190 250 290 190C400 120 520 40 640 18C720 4 770 6 800 10V360H0Z"
          fill="url(#hill-front)"
          filter="url(#watercolor)"
        />
      </motion.svg>

      {/* Paper grain overlay */}
      <svg className="absolute inset-0 size-full opacity-[0.55] mix-blend-multiply">
        <defs>
          <filter id="paper-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix
              values="0 0 0 0 0.45  0 0 0 0 0.40  0 0 0 0 0.32  0 0 0 0.09 0"
            />
          </filter>
          <filter id="paper-fibers">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.04"
              numOctaves="4"
              seed="7"
            />
            <feColorMatrix
              values="0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 0 0.42  0 0 0 0.07 0"
            />
          </filter>
          {/* Roughens hill edges and adds pigment variation */}
          <filter id="watercolor" x="-5%" y="-10%" width="110%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" result="displaced" />
            <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="9" result="grain" />
            <feColorMatrix in="grain" type="saturate" values="0" result="grainMono" />
            <feComposite in="grainMono" in2="displaced" operator="in" result="grainMasked" />
            <feBlend in="displaced" in2="grainMasked" mode="multiply" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#paper-fibers)" />
        <rect width="100%" height="100%" filter="url(#paper-grain)" />
      </svg>
    </div>
  );
}
