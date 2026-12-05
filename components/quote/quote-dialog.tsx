"use client";

import { toast } from "sonner";

import { QuoteForm } from "@/components/quote/quote-form";
import { LogoMark } from "@/components/shared/logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SERVICES } from "@/lib/site-data";

type QuoteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: string | null;
  /** Changes on every open so the form remounts with fresh state. */
  formKey: number;
};

export function QuoteDialog({
  open,
  onOpenChange,
  serviceId,
  formKey,
}: QuoteDialogProps) {
  const service = SERVICES.find((s) => s.id === serviceId);

  function handleSubmitted(id: string) {
    const picked = SERVICES.find((s) => s.id === id);
    onOpenChange(false);
    toast.success("Request received", {
      description: `A matched ${picked?.title ?? ""} specialist will follow up shortly.`,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-6 overflow-y-auto rounded-none bg-paper p-6 sm:max-w-xl sm:p-10">
        <DialogHeader className="gap-3">
          <div className="flex items-center gap-2 text-ink">
            <LogoMark className="size-3.5" />
            <span className="eyebrow text-ink/70">
              {service ? service.category : "Find your match"}
            </span>
          </div>
          <DialogTitle className="display text-4xl text-ink sm:text-5xl">
            {service ? `${service.title} quote` : "Start a quote"}
          </DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed text-ink/70">
            One short form. Share the essentials and a matched specialist will
            follow up with relevant local options.
          </DialogDescription>
        </DialogHeader>
        <QuoteForm
          key={formKey}
          initialServiceId={serviceId}
          onSubmitted={handleSubmitted}
        />
      </DialogContent>
    </Dialog>
  );
}
