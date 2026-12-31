"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { GoogleLoginButton } from "@/components/google-login-button";
import { AuthCard, errorMessage, fieldClass } from "@/components/auth-form-shared";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardPath } from "@/lib/auth-redirect";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const { session, isPending: sessionPending } = useAuth();
  const [pending, setPending] = useState(false);
  const redirectStarted = useRef(false);

  useEffect(() => {
    if (sessionPending || !session || redirectStarted.current) return;
    redirectStarted.current = true;

    const redirectToDashboard = async () => {
      let role: string | undefined = session.user.role;
      if (!role) {
        const refreshedSession = await authClient.getSession({
          fetchOptions: { cache: "no-store" },
        });
        role = refreshedSession.data?.user.role;
      }
      router.replace(getDashboardPath(role));
      router.refresh();
    };

    void redirectToDashboard();
  }, [router, session, sessionPending]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await authClient.signIn.email({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      if (result.error) {
        toast.error(result.error.message || "Unable to log in.");
        return;
      }

      toast.success("You’re signed in.");
      let role = session?.user.role;
      if (!role) {
        const refreshedSession = await authClient.getSession({
          fetchOptions: { cache: "no-store" },
        });
        role = refreshedSession.data?.user.role;
      }
      redirectStarted.current = true;
      router.replace(getDashboardPath(role));
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard title="Welcome back" description="Log in to continue to your PixelMart account.">
      <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-semibold">
          Email
          <input name="email" type="email" autoComplete="email" required className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={fieldClass}
          />
        </label>
        <button type="submit" disabled={pending} className="pm-button pm-button-primary w-full">
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-[var(--ink-soft)]">
        <span className="h-px flex-1 bg-[var(--line)]" />
        OR
        <span className="h-px flex-1 bg-[var(--line)]" />
      </div>
      <GoogleLoginButton redirectTo={redirectTo} />
      <p className="mt-5 text-center text-sm text-[var(--ink-soft)]">
        New to PixelMart?{" "}
        <Link
          href={`/register${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}
          className="font-bold text-[var(--primary)] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
