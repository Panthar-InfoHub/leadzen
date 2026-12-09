const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateRequired(value: string, label: string) {
  return value.trim() ? undefined : `${label} is required.`;
}

export function validateEmail(value: string) {
  if (!value.trim()) return "Email is required.";
  return EMAIL_RE.test(value.trim()) ? undefined : "Enter a valid email address.";
}

export function validatePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "Phone is required.";
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"))
    ? undefined
    : "Enter a valid 10-digit US phone number.";
}

export function validateZip(value: string) {
  if (!value.trim()) return "ZIP code is required.";
  return /^\d{5}(-\d{4})?$/.test(value.trim())
    ? undefined
    : "Enter a valid 5-digit ZIP code.";
}

export function validateConsent(accepted: boolean) {
  return accepted ? undefined : "Please confirm your consent to continue.";
}

/** Formats raw input as (555) 000-0000 while typing. */
export function formatPhone(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export function hasErrors(errors: Record<string, string | undefined>) {
  return Object.values(errors).some(Boolean);
}
