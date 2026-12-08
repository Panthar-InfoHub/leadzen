"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";
import { getSafeCallbackUrl } from "@/lib/safe-redirect";
import { cn } from "@/lib/utils";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

type GoogleSignInButtonProps = {
  callbackUrl?: string;
  className?: string;
};

export function GoogleSignInButton({
  callbackUrl,
  className,
}: GoogleSignInButtonProps) {
  const [isPending, setIsPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  const safeCallbackUrl = getSafeCallbackUrl(callbackUrl, "/dashboard");

  async function handleGoogleSignIn() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsPending(true);
    setErrorMessage(null);

    try {
      const result = await signIn.social({
        provider: "google",
        callbackURL: safeCallbackUrl,
      });

      if (result?.error) {
        const message =
          result.error.message ||
          "Could not start Google sign-in. Please try again.";
        setErrorMessage(message);
        toast.error("Sign-in failed", { description: message });
        inFlightRef.current = false;
        setIsPending(false);
      }
    } catch {
      const message =
        "Unable to reach the authentication service. Please try again.";
      setErrorMessage(message);
      toast.error("Sign-in failed", { description: message });
      inFlightRef.current = false;
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="brand"
        size="pill"
        disabled={isPending}
        aria-busy={isPending}
        onClick={handleGoogleSignIn}
        className={cn("w-full justify-center", className)}
      >
        {isPending ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            <span>Connecting to Google…</span>
          </>
        ) : (
          <>
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-paper">
              <GoogleIcon className="size-3.5" />
            </span>
            <span>Continue with Google</span>
          </>
        )}
      </Button>

      {errorMessage && (
        <p role="alert" className="text-center text-xs text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

