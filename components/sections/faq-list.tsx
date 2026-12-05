"use client";

import { Plus } from "lucide-react";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
} from "@/components/ui/accordion";
import { FAQS } from "@/lib/site-data";

export function FaqList() {
  return (
    <Accordion className="border-y border-ink/15">
      {FAQS.map((faq) => (
        <AccordionItem
          key={faq.question}
          value={faq.question}
          className="border-ink/15 not-last:border-b"
        >
          {/* Custom trigger: plus icon that rotates into an × when open */}
          <AccordionPrimitive.Header className="flex">
            <AccordionPrimitive.Trigger className="group flex flex-1 cursor-pointer items-center justify-between gap-6 py-8 text-left font-heading text-[clamp(1.2rem,1.7vw,1.5rem)] tracking-[-0.02em] text-ink outline-none focus-visible:underline">
              {faq.question}
              <Plus className="size-6 shrink-0 text-forest transition-transform duration-300 group-aria-expanded:rotate-45" />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionContent className="max-w-xl pb-8 text-[17px] leading-relaxed text-ink/70">
            {faq.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
