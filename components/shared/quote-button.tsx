"use client";

import * as React from "react";

import { useLead } from "@/components/providers/lead-provider";
import { Button } from "@/components/ui/button";

type QuoteButtonProps = React.ComponentProps<typeof Button> & {
  serviceId?: string;
};

/** Any button that opens the quote dialog (optionally for one service). */
export function QuoteButton({ serviceId, onClick, ...props }: QuoteButtonProps) {
  const { openQuote } = useLead();
  return (
    <Button
      {...props}
      onClick={(e) => {
        onClick?.(e);
        openQuote(serviceId);
      }}
    />
  );
}
