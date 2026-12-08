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
  validateEmail,
  validatePhone,
  validateRequired,
} from "@/lib/validation";

type Fields = "vertical" | "name" | "company" | "email" | "phone";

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
  const [errors, setErrors] = React.useState<FieldErrors<Fields>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);
  const timerRef = React.useRef<number | null>(null);
  const reduce = useReducedMotion();
  const copy = COPY[role];

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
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

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const next: FieldErrors<Fields> = {
      vertical: vertical ? undefined : "Choose a vertical.",
      name: validateRequired(form.name, "Full name"),
      company: validateRequired(form.company, "Company"),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
    };
    setErrors(next);
    if (hasErrors(next)) return;

    // UI only: no backend yet. Simulate a short request.
    submittingRef.current = true;
    setSubmitting(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      submittingRef.current = false;
      setSubmitting(false);
      setForm(initialForm);
      toast.success("Thanks, we’ll be in touch", {
        description: `Our partnerships team will review your ${role} request within one business day.`,
      });
    }, 800);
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

        <FormField id="partner-message" label="How can we help?" optional>
          <Textarea
            id="partner-message"
            placeholder={copy.helpPlaceholder}
            value={form.message}
            onChange={update("message")}
            className={`${fieldInputClass} h-auto min-h-24 py-3`}
          />
        </FormField>

        <Button
          type="submit"
          variant="brand"
          size="pill"
          disabled={submitting}
          className="group self-start"
        >
          {submitting ? "Sending…" : copy.submit}
          <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Button>

        <p className="text-xs leading-relaxed text-ink/60">{PARTNER_CONSENT}</p>
      </form>
    </div>
  );
}
