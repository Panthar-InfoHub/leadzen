import { ArrowRight } from "lucide-react";

import { FaqList } from "@/components/sections/faq-list";
import { QuoteButton } from "@/components/shared/quote-button";
import { Reveal } from "@/components/shared/reveal";

export function Faq() {
  return (
    <section id="faq" className="bg-mist py-24 sm:py-32 lg:py-44">
      <div className="shell grid gap-14 lg:grid-cols-2 lg:gap-24">
        <Reveal>
          <p className="eyebrow text-moss">Answers, clearly</p>
          <h2 className="display mt-6 max-w-[10ch] text-[clamp(2.6rem,5vw,4.75rem)] text-forest">
            Questions before you start?
          </h2>
          <p className="mt-10 max-w-md text-lg leading-relaxed text-ink/70 sm:text-[21px] sm:leading-[1.6]">
            Everything you need to know about exploring services and requesting
            support.
          </p>
          <QuoteButton variant="brand" size="pill" className="group mt-12">
            Start a quote
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </QuoteButton>
        </Reveal>

        <Reveal delay={0.15}>
          <FaqList />
        </Reveal>
      </div>
    </section>
  );
}
