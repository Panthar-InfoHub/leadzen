import { Reveal } from "@/components/shared/reveal";
import { ServiceCard } from "@/components/sections/services/service-card";
import { SERVICES } from "@/lib/site-data";

export function Services() {
  return (
    <section id="services" className="bg-forest text-paper">
      <div className="shell grid items-end gap-10 pt-24 pb-20 sm:pt-32 lg:grid-cols-[1.6fr_1fr] lg:pt-40 lg:pb-24">
        <Reveal>
          <p className="eyebrow text-paper/70">Where can we help?</p>
          <h2 className="display mt-6 max-w-[18ch] text-[clamp(2.6rem,5vw,4.75rem)]">
            Pick a service. Get help without the detour.
          </h2>
        </Reveal>
        <Reveal delay={0.15} className="lg:justify-self-end">
          <p className="max-w-[17rem] text-lg leading-relaxed text-paper/75">
            Choose a service to open its short quote form immediately.
          </p>
        </Reveal>
      </div>

      {/* Hairline grid: 1px gaps show the border colour through */}
      <ul className="grid gap-px border-t border-paper/12 bg-paper/12 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map((service, i) => (
          <Reveal as="li" key={service.id} delay={(i % 4) * 0.08} className="relative bg-forest focus-within:z-10 hover:z-10">
            <ServiceCard service={service} />
          </Reveal>
        ))}
        {/* Filler cell keeps the grid edge clean when the count is odd */}
        <li aria-hidden="true" className="hidden bg-forest sm:block" />
      </ul>
    </section>
  );
}
