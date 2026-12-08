import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { getSafeCallbackUrl } from "@/lib/safe-redirect";

/**
 * Optimistic cookie-presence check for protected routes.
 * Never treat cookie presence as proof of authentication: `app/dashboard/page.tsx`
 * remains the authoritative server-side session verification boundary via `auth.api.getSession`.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const requestedPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    const safeCallback = getSafeCallbackUrl(requestedPath, "/dashboard");
    loginUrl.searchParams.set("callbackUrl", safeCallback);
    return NextResponse.redirect(loginUrl, 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};

