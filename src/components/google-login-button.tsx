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
      const callbackURL = `/auth/callback${
        safeRedirect ? `?redirect=${encodeURIComponent(safeRedirect)}` : ""
      }`;
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        disableRedirect: true,
      });
      if (result.error) {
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
