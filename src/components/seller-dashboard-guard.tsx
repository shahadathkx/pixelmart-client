"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Loading from "@/app/loading";
import { ApiError, apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { parseSellerApplication } from "@/lib/seller-application";

type GuardResult = {
  key: string;
  allowed: boolean;
  error?: string;
};

export function SellerDashboardGuard({ children }: { children: ReactNode }) {
  const { session, role, isPending } = useAuth();
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const userId = session?.user.id;
  const requestKey = `${userId ?? "anonymous"}:${attempt}`;
  const [result, setResult] = useState<GuardResult | null>(null);
  const isLoading = isPending || result?.key !== requestKey;
  const error = result?.key === requestKey ? result.error : undefined;

  useEffect(() => {
    if (isPending) return;
    if (!userId) {
      router.replace(`/login?redirect=${encodeURIComponent("/dashboard/seller")}`);
      return;
    }

    let active = true;
    apiFetch<unknown>("/api/seller-applications/me")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const application = parseSellerApplication(response.data);
        if (application?.status === "approved" || (!application && role === "seller")) {
          if (active) setResult({ key: requestKey, allowed: true });
        } else {
          router.replace("/unauthorized");
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 404) {
          if (role === "seller") setResult({ key: requestKey, allowed: true });
          else router.replace("/unauthorized");
          return;
        }
        const message = cause instanceof Error
          ? cause.message
          : "Unable to verify seller application status.";
        setResult({ key: requestKey, allowed: false, error: message });
        toast.error(message);
      });

    return () => {
      active = false;
    };
  }, [attempt, isPending, requestKey, role, router, userId]);

  if (isLoading) return <Loading />;
  if (error) {
    return (
      <section role="alert" className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 sm:px-8">
        <p className="text-red-700">{error}</p>
        <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((value) => value + 1)}>
          Try again
        </button>
      </section>
    );
  }
  if (!result?.allowed) return <Loading />;
  return children;
}
