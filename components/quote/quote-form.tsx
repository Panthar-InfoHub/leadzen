"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";

import { FormField, fieldInputClass } from "@/components/shared/form-field";
import { ServiceSelect } from "@/components/shared/service-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PARTNER_CONSENT } from "@/lib/site-data";
import {
  type FieldErrors,
  formatPhone,
  hasErrors,
  validateEmail,
  validatePhone,
  validateRequired,
  validateZip,
} from "@/lib/validation";

type QuoteFields = "service" | "name" | "email" | "phone" | "zip";

type QuoteFormProps = {
  initialServiceId: string | null;
  onSubmitted: (serviceId: string) => void;
};

export function QuoteForm({ initialServiceId, onSubmitted }: QuoteFormProps) {
  const [service, setService] = React.useState<string | null>(initialServiceId);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [zip, setZip] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors<QuoteFields>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      submittingRef.current = false;
    };
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const next: FieldErrors<QuoteFields> = {
      service: service ? undefined : "Choose a service.",
      name: validateRequired(name, "Full name"),
      email: validateEmail(email),
      phone: validatePhone(phone),
      zip: validateZip(zip),
    };
    setErrors(next);
    if (hasErrors(next) || !service) return;

    // UI only: no backend yet. Simulate a short request.
    submittingRef.current = true;
    setSubmitting(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      submittingRef.current = false;
      setSubmitting(false);
      onSubmitted(service);
    }, 700);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FormField id="quote-service" label="Service needed" error={errors.service}>
        <ServiceSelect
          id="quote-service"
          value={service}
          onChange={setService}
          invalid={!!errors.service}
          describedBy={errors.service ? "quote-service-error" : undefined}
        />
      </FormField>

      <FormField id="quote-name" label="Full name" error={errors.name}>
        <Input
          id="quote-name"
          autoComplete="name"
          placeholder="Jane Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "quote-name-error" : undefined}
          className={fieldInputClass}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="quote-email" label="Email" error={errors.email}>
          <Input
            id="quote-email"
            type="email"
            autoComplete="email"
            placeholder="jane@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "quote-email-error" : undefined}
            className={fieldInputClass}
          />
        </FormField>
        <FormField id="quote-phone" label="Phone" error={errors.phone}>
          <Input
            id="quote-phone"
            type="tel"
            autoComplete="tel"
            placeholder="(555) 000-0000"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "quote-phone-error" : undefined}
            className={fieldInputClass}
          />
        </FormField>
      </div>

      <FormField id="quote-zip" label="ZIP code" error={errors.zip}>
        <Input
          id="quote-zip"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="10001"
          maxLength={10}
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          aria-invalid={!!errors.zip}
          aria-describedby={errors.zip ? "quote-zip-error" : undefined}
          className={fieldInputClass}
        />
      </FormField>

      <FormField id="quote-details" label="Anything we should know?" optional>
        <Textarea
          id="quote-details"
          placeholder="Add context only if you want to…"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          className={`${fieldInputClass} h-auto min-h-20 py-3`}
        />
      </FormField>

      <Button
        type="submit"
        variant="brand"
        size="pill"
        disabled={submitting}
        className="w-full sm:w-auto sm:self-start"
      >
        {submitting ? "Sending…" : "Get my quotes"}
        <ArrowRight />
      </Button>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {PARTNER_CONSENT}
      </p>
    </form>
  );
}
