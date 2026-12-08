"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function SignOutButton({
  redirectTo = "/login",
  className,
}: {
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [isPending, setIsPending] = React.useState(false);
  const inFlightRef = React.useRef(false);

  async function handleSignOut() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsPending(true);

    try {
      const result = await signOut();
      if (result?.error) {
        toast.error("Sign-out failed", {
          description: result.error.message || "Please try again.",
        });
        inFlightRef.current = false;
        setIsPending(false);
        return;
      }

      toast.success("Signed out");
      router.replace(redirectTo);
      router.refresh();
    } catch {
      toast.error("Sign-out failed", {
        description: "Unable to sign out right now. Please try again.",
      });
      inFlightRef.current = false;
      setIsPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="brand-outline"
      size="pill-sm"
      disabled={isPending}
      aria-busy={isPending}
      onClick={handleSignOut}
      className={cn(className)}
    >
      {isPending ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          <span>Signing out…</span>
        </>
      ) : (
        <>
          <LogOut aria-hidden="true" />
          <span>Sign out</span>
        </>
      )}
    </Button>
  );
}

