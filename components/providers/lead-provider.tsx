"use client";

import * as React from "react";

import { QuoteDialog } from "@/components/quote/quote-dialog";

export type PartnerRole = "buyer" | "publisher";

type LeadContextValue = {
  /** Opens the quote dialog, optionally preselecting a service id. */
  openQuote: (serviceId?: string) => void;
  partnerRole: PartnerRole;
  /** Sets the partner role and scrolls to the partner form. */
  goToPartners: (role: PartnerRole) => void;
  setPartnerRole: (role: PartnerRole) => void;
};

const LeadContext = React.createContext<LeadContextValue | null>(null);

export function LeadProvider({ children }: { children: React.ReactNode }) {
  const [quoteOpen, setQuoteOpen] = React.useState(false);
  const [serviceId, setServiceId] = React.useState<string | null>(null);
  const [formKey, setFormKey] = React.useState(0);
  const [partnerRole, setPartnerRole] = React.useState<PartnerRole>("buyer");

  const openQuote = React.useCallback((id?: string) => {
    setServiceId(id ?? null);
    setFormKey((k) => k + 1);
    setQuoteOpen(true);
  }, []);

  const goToPartners = React.useCallback((role: PartnerRole) => {
    setPartnerRole(role);
    document
      .getElementById("partners")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const value = React.useMemo(
    () => ({ openQuote, partnerRole, goToPartners, setPartnerRole }),
    [openQuote, partnerRole, goToPartners]
  );

  return (
    <LeadContext.Provider value={value}>
      {children}
      <QuoteDialog
        open={quoteOpen}
        onOpenChange={setQuoteOpen}
        serviceId={serviceId}
        formKey={formKey}
      />
    </LeadContext.Provider>
  );
}

export function useLead() {
  const ctx = React.useContext(LeadContext);
  if (!ctx) throw new Error("useLead must be used within <LeadProvider>");
  return ctx;
}
