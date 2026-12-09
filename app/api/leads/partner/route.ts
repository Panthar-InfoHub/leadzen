import type { NextRequest } from "next/server";

import { handleLeadSubmission } from "@/lib/api/lead-handler";
import { createPartnerApplication } from "@/lib/leads-db";
import { partnerSubmissionSchema } from "@/lib/schemas/leads";

export async function POST(request: NextRequest) {
  return handleLeadSubmission(request, {
    routeKey: "leads-partner",
    schema: partnerSubmissionSchema,
    persist: (parsed, context) => createPartnerApplication(parsed, context),
  });
}

