"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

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
  validateConsent,
  validateEmail,
  validatePhone,
  validateRequired,
  validateZip,
} from "@/lib/validation";

type QuoteFields = "service" | "name" | "email" | "phone" | "zip" | "details" | "consent";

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
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [website, setWebsite] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors<QuoteFields>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      submittingRef.current = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const next: FieldErrors<QuoteFields> = {
      service: service ? undefined : "Choose a service.",
      name: validateRequired(name, "Full name"),
      email: validateEmail(email),
      phone: validatePhone(phone),
      zip: validateZip(zip),
      consent: validateConsent(consentAccepted),
    };
    setErrors(next);
    setFormError(null);
    if (hasErrors(next) || !service || !consentAccepted) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/leads/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service,
          name,
          email,
          phone,
          zip,
          details,
          consentAccepted: true,
          website: website || undefined,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (!mountedRef.current) return;

      if (!response.ok || !payload?.ok) {
        if (payload?.fieldErrors) {
          setErrors({
            service: payload.fieldErrors.service,
            name: payload.fieldErrors.name,
            email: payload.fieldErrors.email,
            phone: payload.fieldErrors.phone,
            zip: payload.fieldErrors.zip,
            details: payload.fieldErrors.details,
            consent: payload.fieldErrors.consentAccepted,
          });
        }
        const message =
          payload?.error ||
          "We could not submit your request right now. Please try again.";
        setFormError(message);
        toast.error("Submission not completed", { description: message });
        return;
      }

      onSubmitted(service);
    } catch {
      if (!mountedRef.current) return;
      const message =
        "Unable to reach the server. Check your connection and try again.";
      setFormError(message);
      toast.error("Connection error", { description: message });
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
      />

      {formError && (
        <div
          role="alert"
          className="border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive"
        >
          {formError}
        </div>
      )}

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

      <FormField
        id="quote-details"
        label="Anything we should know?"
        error={errors.details}
        optional
      >
        <Textarea
          id="quote-details"
          placeholder="Add context only if you want to…"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          aria-invalid={!!errors.details}
          aria-describedby={errors.details ? "quote-details-error" : undefined}
          className={`${fieldInputClass} h-auto min-h-20 py-3`}
        />
      </FormField>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="quote-consent"
          className="flex cursor-pointer items-start gap-3 text-[11px] leading-relaxed text-muted-foreground"
        >
          <input
            id="quote-consent"
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? "quote-consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-none border border-ink/30 accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          />
          <span>{PARTNER_CONSENT}</span>
        </label>
        {errors.consent && (
          <p
            id="quote-consent-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.consent}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="brand"
        size="pill"
        disabled={submitting}
        aria-busy={submitting}
        className="w-full sm:w-auto sm:self-start"
      >
        {submitting ? "Sending…" : "Get my quotes"}
        <ArrowRight />
      </Button>
    </form>
  );
}
