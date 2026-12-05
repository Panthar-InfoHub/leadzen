import { PartnerForm } from "@/components/sections/partners/partner-form";
import { Reveal } from "@/components/shared/reveal";
import { SITE } from "@/lib/site-data";

export function Partners() {
  return (
    <section id="partners" className="bg-paper py-24 sm:py-32 lg:py-40">
      <div className="shell grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <Reveal>
          <p className="eyebrow text-moss">For partners</p>
          <h2 className="display mt-6 max-w-[12ch] text-[clamp(2.6rem,5vw,4.75rem)] text-forest">
            Built for buyers and publishers, too.
          </h2>
          <p className="mt-10 max-w-md text-lg leading-relaxed text-ink/70 sm:text-[21px] sm:leading-[1.6]">
            Access quality lead opportunities or introduce your traffic supply
            to {SITE.name}&rsquo;s team.
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <PartnerForm />
        </Reveal>
      </div>
    </section>
  );
}
