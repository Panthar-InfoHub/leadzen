import { headers } from "next/headers";

import { auth, type Session } from "@/lib/auth";

/**
 * Retrieves the current authenticated session on the server using request headers.
 * Returns `null` when no valid session cookie is present.
 */
export async function getServerSession(): Promise<Session | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}

