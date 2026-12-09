"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import {
  type PartnerRole,
  useLead,
} from "@/components/providers/lead-provider";
import { FormField, fieldInputClass } from "@/components/shared/form-field";
import { ServiceSelect } from "@/components/shared/service-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PARTNER_CONSENT, SERVICES } from "@/lib/site-data";
import { cn } from "@/lib/utils";
import {
  type FieldErrors,
  formatPhone,
  hasErrors,
  validateConsent,
  validateEmail,
  validatePhone,
  validateRequired,
} from "@/lib/validation";

type Fields =
  | "vertical"
  | "name"
  | "company"
  | "email"
  | "phone"
  | "message"
  | "consent";

const ROLES: { value: PartnerRole; label: string }[] = [
  { value: "buyer", label: "I’m a buyer" },
  { value: "publisher", label: "I’m a publisher" },
];

const COPY: Record<
  PartnerRole,
  { verticalLabel: string; helpPlaceholder: string; submit: string }
> = {
  buyer: {
    verticalLabel: "Vertical / service needed",
    helpPlaceholder: "Target states, lead volume, or requirements…",
    submit: "Request buyer access",
  },
  publisher: {
    verticalLabel: "Vertical / traffic offered",
    helpPlaceholder: "Traffic sources, monthly volume, or compliance details…",
    submit: "Request publisher access",
  },
};

const initialForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  message: "",
};

export function PartnerForm() {
  const { partnerRole: role, setPartnerRole } = useLead();
  const [vertical, setVertical] = React.useState<string | null>(SERVICES[0].id);
  const [form, setForm] = React.useState(initialForm);
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [website, setWebsite] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors<Fields>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);
  const mountedRef = React.useRef(true);
  const reduce = useReducedMotion();
  const copy = COPY[role];

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      submittingRef.current = false;
    };
  }, []);

  const update =
    (key: keyof typeof initialForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value =
        key === "phone" ? formatPhone(e.target.value) : e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
    };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const next: FieldErrors<Fields> = {
      vertical: vertical ? undefined : "Choose a vertical.",
      name: validateRequired(form.name, "Full name"),
      company: validateRequired(form.company, "Company"),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      consent: validateConsent(consentAccepted),
    };
    setErrors(next);
    setFormError(null);
    if (hasErrors(next) || !vertical || !consentAccepted) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/leads/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          vertical,
          name: form.name,
          company: form.company,
          email: form.email,
          phone: form.phone,
          message: form.message,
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
            vertical: payload.fieldErrors.vertical,
            name: payload.fieldErrors.name,
            company: payload.fieldErrors.company,
            email: payload.fieldErrors.email,
            phone: payload.fieldErrors.phone,
            message: payload.fieldErrors.message,
            consent: payload.fieldErrors.consentAccepted,
          });
        }
        const message =
          payload?.error ||
          "We could not submit your partner inquiry right now. Please try again.";
        setFormError(message);
        toast.error("Submission not completed", { description: message });
        return;
      }

      setForm(initialForm);
      setConsentAccepted(false);
      setErrors({});
      setFormError(null);
      toast.success("Thanks, we’ll be in touch", {
        description: `Our partnerships team will review your ${role} request within one business day.`,
      });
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
    <div className="border border-ink/12 bg-mist p-6 sm:p-9">
      {/* Buyer / publisher segmented toggle */}
      <div
        role="radiogroup"
        aria-label="I am a"
        className="relative inline-grid grid-cols-2 rounded-full bg-stone p-1.5 ring-1 ring-ink/10"
      >
        {ROLES.map((r) => {
          const active = r.value === role;
          return (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setPartnerRole(r.value);
                setErrors({});
                setFormError(null);
              }}
              className={cn(
                "relative z-10 rounded-full px-5 py-3 text-sm font-semibold transition-colors duration-300 sm:px-7",
                active ? "text-paper" : "text-ink/70 hover:text-ink"
              )}
            >
              {active && (
                <motion.span
                  layoutId="partner-role-pill"
                  className="absolute inset-0 -z-10 rounded-full bg-ink shadow-md"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 34 }
                  }
                />
              )}
              {r.label}
            </button>
          );
        })}
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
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

        <FormField id="partner-vertical" label={copy.verticalLabel} error={errors.vertical}>
          <ServiceSelect
            id="partner-vertical"
            value={vertical}
            onChange={setVertical}
            invalid={!!errors.vertical}
            describedBy={errors.vertical ? "partner-vertical-error" : undefined}
          />
        </FormField>

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField id="partner-name" label="Full name" error={errors.name}>
            <Input
              id="partner-name"
              autoComplete="name"
              placeholder="Jane Doe"
              value={form.name}
              onChange={update("name")}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "partner-name-error" : undefined}
              className={fieldInputClass}
            />
          </FormField>
          <FormField id="partner-company" label="Company" error={errors.company}>
            <Input
              id="partner-company"
              autoComplete="organization"
              placeholder="Company name"
              value={form.company}
              onChange={update("company")}
              aria-invalid={!!errors.company}
              aria-describedby={errors.company ? "partner-company-error" : undefined}
              className={fieldInputClass}
            />
          </FormField>
          <FormField id="partner-email" label="Email" error={errors.email}>
            <Input
              id="partner-email"
              type="email"
              autoComplete="email"
              placeholder="jane@company.com"
              value={form.email}
              onChange={update("email")}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "partner-email-error" : undefined}
              className={fieldInputClass}
            />
          </FormField>
          <FormField id="partner-phone" label="Phone" error={errors.phone}>
            <Input
              id="partner-phone"
              type="tel"
              autoComplete="tel"
              placeholder="(555) 000-0000"
              value={form.phone}
              onChange={update("phone")}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "partner-phone-error" : undefined}
              className={fieldInputClass}
            />
          </FormField>
        </div>

        <FormField
          id="partner-message"
          label="How can we help?"
          error={errors.message}
          optional
        >
          <Textarea
            id="partner-message"
            placeholder={copy.helpPlaceholder}
            value={form.message}
            onChange={update("message")}
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? "partner-message-error" : undefined}
            className={`${fieldInputClass} h-auto min-h-24 py-3`}
          />
        </FormField>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="partner-consent"
            className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink/60"
          >
            <input
              id="partner-consent"
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              aria-invalid={!!errors.consent}
              aria-describedby={errors.consent ? "partner-consent-error" : undefined}
              className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-none border border-ink/30 accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            />
            <span>{PARTNER_CONSENT}</span>
          </label>
          {errors.consent && (
            <p
              id="partner-consent-error"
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
          className="group self-start"
        >
          {submitting ? "Sending…" : copy.submit}
          <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Button>
      </form>
    </div>
  );
}
