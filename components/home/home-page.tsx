import { FloatingCta } from "@/components/layout/floating-cta";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LeadProvider } from "@/components/providers/lead-provider";
import { Faq } from "@/components/sections/faq";
import { FinalCta } from "@/components/sections/final-cta";
import { Hero } from "@/components/sections/hero/hero";
import { Intro } from "@/components/sections/intro";
import { Partners } from "@/components/sections/partners/partners";
import { Process } from "@/components/sections/process";
import { Services } from "@/components/sections/services/services";

/** Composes the LeadZen landing page from its section components. */
export function HomePage() {
  return (
    <LeadProvider>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Intro />
        <Services />
        <Process />
        <Partners />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
      <FloatingCta />
    </LeadProvider>
  );
}
