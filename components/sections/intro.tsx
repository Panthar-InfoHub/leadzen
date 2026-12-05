import { ArrowLink } from "@/components/shared/arrow-link";
import { Reveal } from "@/components/shared/reveal";
import { SITE } from "@/lib/site-data";

export function Intro() {
  return (
    <section id="intro" className="bg-paper py-24 sm:py-32 lg:py-44">
      <div className="shell grid items-center gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
        <Reveal>
          <p className="eyebrow text-moss">Designed around real life</p>
          <h2 className="display mt-6 max-w-[16ch] text-[clamp(2.6rem,5vw,4.75rem)] text-forest">
            Big decisions deserve a more human starting point.
          </h2>
        </Reveal>

        <Reveal delay={0.15} className="lg:justify-self-end">
          <p className="max-w-md text-lg leading-relaxed text-ink/70 sm:text-[22px] sm:leading-[1.6]">
            {SITE.name} brings helpful choices into one considered place—so you
            can spend less time sorting through options and more time moving
            forward.
          </p>
          <ArrowLink href="#how-it-works" underline className="mt-10 text-ink">
            How {SITE.name} works
          </ArrowLink>
        </Reveal>
      </div>
    </section>
  );
}
