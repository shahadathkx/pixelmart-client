"use client";

import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/components/auth-form-shared";
import { authClient } from "@/lib/auth-client";
import { getSafeRedirectPath } from "@/lib/auth-redirect";

export function GoogleLoginButton({ redirectTo }: { redirectTo?: string }) {
  const [pending, setPending] = useState(false);

  async function handleGoogleSignIn() {
    setPending(true);
    try {
      const safeRedirect = getSafeRedirectPath(redirectTo);
      const appURL =
        process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
        window.location.origin;
      const callbackURL = new URL("/auth/callback", appURL);
      if (safeRedirect) callbackURL.searchParams.set("redirect", safeRedirect);
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackURL.toString(),
        disableRedirect: true,
      });
      if (result.error) {
        console.error("[Google sign-in] Failed:", result);
        toast.error(result.error.message || "Unable to continue with Google.");
      } else if (result.data.url) {
        window.location.assign(result.data.url);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={handleGoogleSignIn}
      className="pm-button pm-button-outline w-full"
    >
      {pending ? "Connecting to Google…" : "Continue with Google"}
    </button>
  );
}
