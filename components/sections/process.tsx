import { ArrowRight } from "lucide-react";

import { QuoteButton } from "@/components/shared/quote-button";
import { Reveal } from "@/components/shared/reveal";
import { PROCESS_STEPS } from "@/lib/site-data";

export function Process() {
  return (
    <section id="how-it-works" className="bg-stone py-24 sm:py-32 lg:py-40">
      <div className="shell grid gap-16 lg:grid-cols-2 lg:gap-24">
        <Reveal className="lg:sticky lg:top-36 lg:self-start">
          <p className="eyebrow text-moss">A simpler process</p>
          <h2 className="display mt-6 text-[clamp(2.6rem,5vw,4.75rem)] text-forest">
            One service.
            <br />
            One short form.
            <br />
            Clear next steps.
          </h2>
          <p className="mt-10 max-w-lg text-lg leading-relaxed text-ink/70 sm:text-[21px] sm:leading-[1.6]">
            Choose what you need and share only the essentials to start
            receiving relevant local options.
          </p>
          <QuoteButton variant="brand" size="pill" className="group mt-12">
            Start a quote
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </QuoteButton>
        </Reveal>

        <ol className="border-t border-ink/15">
          {PROCESS_STEPS.map((step, i) => (
            <Reveal
              as="li"
              key={step.number}
              delay={i * 0.1}
              className="group grid grid-cols-[3rem_1fr] gap-4 border-b border-ink/15 py-10 sm:grid-cols-[7rem_1fr] sm:py-12"
            >
              <span className="pt-2 text-[13px] tracking-[0.14em] text-ink/60">
                {step.number}
              </span>
              <div>
                <h3 className="font-heading text-[clamp(1.6rem,2.4vw,2.1rem)] tracking-[-0.035em] text-forest transition-transform duration-500 group-hover:translate-x-1">
                  {step.title}
                </h3>
                <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink/70">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
