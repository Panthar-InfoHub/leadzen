export const SITE = {
  name: "LeadZen",
  legalName: "LeadZen Solutions",
  tagline: "A more considered way to navigate life's next decision.",
  copyrightYear: 2026,
} as const;

export type Service = {
  id: string;
  number: string;
  badge: string;
  category: string;
  title: string;
  description: string;
  /** Label used in quote/partner form selects */
  formLabel: string;
};

export const SERVICES: Service[] = [
  {
    id: "health-life",
    number: "01",
    badge: "~2 min turnaround",
    category: "Protection",
    title: "Health & Life",
    description:
      "Compare health, life, final expense, SSDI, and Medicare options.",
    formLabel: "Health & Life Insurance",
  },
  {
    id: "auto-home",
    number: "02",
    badge: "50-state network",
    category: "Insurance",
    title: "Auto & Home",
    description:
      "Find coverage for your vehicle, home, and the things that keep life moving.",
    formLabel: "Auto & Home Insurance",
  },
  {
    id: "home-services",
    number: "03",
    badge: "Pre-screened pros",
    category: "Home services",
    title: "Home Services",
    description:
      "Meet vetted professionals for repairs, renovations, maintenance, and more.",
    formLabel: "Home Services",
  },
  {
    id: "finance",
    number: "04",
    badge: "No obligation",
    category: "Financial wellbeing",
    title: "Finance",
    description:
      "Explore debt relief, loans, and practical steps toward financial wellbeing.",
    formLabel: "Finance & Debt Relief",
  },
  {
    id: "legal",
    number: "05",
    badge: "Confidential review",
    category: "Legal services",
    title: "Legal Help",
    description:
      "Connect with local legal support for the moments when advocacy matters.",
    formLabel: "Legal Help",
  },
  {
    id: "medicare",
    number: "06",
    badge: "Licensed specialists",
    category: "Medicare plans",
    title: "Medicare",
    description:
      "Compare Medicare Advantage, Supplement, and prescription drug plans.",
    formLabel: "Medicare Plans",
  },
  {
    id: "travel",
    number: "07",
    badge: "Direct assistance",
    category: "Travel planning",
    title: "Travel",
    description:
      "Compare flights and vacation packages for the trip ahead.",
    formLabel: "Travel",
  },
];

export const SERVICE_SELECT_ITEMS = SERVICES.map((s) => ({
  value: s.id,
  label: s.formLabel,
}));

export const NAV_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
] as const;

export const PROCESS_STEPS = [
  {
    number: "01",
    title: "Choose your service",
    description:
      "Pick the help you need and open its short quote form right away.",
  },
  {
    number: "02",
    title: "Share the essentials",
    description:
      "Provide your name, contact details, and ZIP code. Add context only if you want to.",
  },
  {
    number: "03",
    title: "Get local options",
    description:
      "A matched specialist follows up with relevant quotes and next steps.",
  },
] as const;

export const FAQS = [
  {
    question: `Is ${SITE.legalName} really free to use?`,
    answer:
      "Yes. Comparing options and requesting quotes through LeadZen costs you nothing. We're compensated by the providers in our network, never by you, and there's no obligation to choose any offer you receive.",
  },
  {
    question: "How do you find and vet professionals?",
    answer:
      "We partner with licensed carriers, agencies, and service professionals across the US. Partners are reviewed for licensing, service area, and track record before they can receive requests, and we continue to monitor feedback after they join.",
  },
  {
    question: "How quickly will I receive quotes?",
    answer:
      "Most requests are matched within minutes. Depending on the service and your location, a specialist typically follows up the same business day with relevant options and next steps.",
  },
  {
    question: "Is my personal information secure?",
    answer:
      "Your details are transmitted over encrypted connections and shared only with the providers matched to your request. We never sell your information to unrelated third parties, and you can ask us to delete it at any time.",
  },
] as const;

export const PARTNER_CONSENT = `By submitting, you agree to receive communications from ${SITE.legalName} at the email and phone number provided. Consent is not a condition of purchase. Message and data rates may apply.`;
