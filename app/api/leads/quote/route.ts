import type { NextRequest } from "next/server";

import { handleLeadSubmission } from "@/lib/api/lead-handler";
import { createQuoteRequest } from "@/lib/leads-db";
import { quoteSubmissionSchema } from "@/lib/schemas/leads";

export async function POST(request: NextRequest) {
  return handleLeadSubmission(request, {
    routeKey: "leads-quote",
    schema: quoteSubmissionSchema,
    persist: (parsed, context) => createQuoteRequest(parsed, context),
  });
}

