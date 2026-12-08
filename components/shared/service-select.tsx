"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SERVICE_SELECT_ITEMS } from "@/lib/site-data";
import { cn } from "@/lib/utils";

type ServiceSelectProps = {
  id: string;
  value: string | null;
  onChange: (value: string | null) => void;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
};

export function ServiceSelect({
  id,
  value,
  onChange,
  invalid,
  describedBy,
  className,
}: ServiceSelectProps) {
  return (
    <Select
      items={SERVICE_SELECT_ITEMS}
      value={value}
      onValueChange={(v) => onChange(v as string | null)}
    >
      <SelectTrigger
        id={id}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={cn(
          "h-12! w-full rounded-none border-ink/15 bg-white px-4 text-base text-ink focus-visible:border-ink/40 focus-visible:ring-ink/10",
          className
        )}
      >
        <SelectValue placeholder="Select a service" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="rounded-md">
        {SERVICE_SELECT_ITEMS.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="py-2 text-[15px]"
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
