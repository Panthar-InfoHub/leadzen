import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Label + control + inline error, styled to match the LeadZen forms. */
export function FormField({
  id,
  label,
  error,
  optional,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label
        htmlFor={id}
        className="text-[12px] font-medium tracking-[0.14em] text-ink/80 uppercase"
      >
        {label}
        {optional && (
          <span className="tracking-normal text-muted-foreground normal-case">
            (optional)
          </span>
        )}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Shared class names so inputs look consistent across forms. */
export const fieldInputClass =
  "h-12 rounded-none border-ink/15 bg-white px-4 text-base text-ink placeholder:text-ink/40 focus-visible:border-ink/40 focus-visible:ring-ink/10 md:text-base";
