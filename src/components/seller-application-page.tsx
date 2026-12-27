"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth-guard";
import { SellerApplicationForm } from "@/components/seller-application-form";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import {
  parseSellerApplication,
  type SellerApplicationStatus,
} from "@/lib/seller-application";

type StatusResult = {
  key: number;
  application: SellerApplicationStatus | null;
  error: string | null;
};

function ApplicationStatusPanel({
  status,
  adminNote,
}: {
  status: SellerApplicationStatus["status"];
  adminNote?: string;
}) {
  const details = {
    pending: {
      title: "Application pending",
      description: "Your application is being reviewed. You can’t submit another application while this one is pending.",
      style: "border-amber-200 bg-amber-50",
    },
    approved: {
      title: "Application approved",
      description: "Your seller account is ready.",
      style: "border-emerald-200 bg-emerald-50",
    },
    rejected: {
      title: "Application rejected",
      description: "Review the admin note, update your application, and submit again.",
      style: "border-red-200 bg-red-50",
    },
  }[status];

  return (
    <section className={`rounded-2xl border p-5 ${details.style}`}>
      <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">{details.title}</h2>
      <p className="mt-2 text-sm leading-6">{details.description}</p>
      {adminNote ? (
        <div className="mt-4 rounded-xl bg-white/75 p-4">
          <h3 className="text-sm font-bold">Admin note</h3>
          <p className="mt-1 whitespace-pre-line text-sm leading-6">{adminNote}</p>
        </div>
      ) : null}
      {status === "approved" ? (
        <Link href="/dashboard/seller" className="pm-button pm-button-primary mt-5">
          Go to seller dashboard
        </Link>
      ) : null}
    </section>
  );
}

function SellerApplicationStatusView() {
  const { role } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<StatusResult | null>(null);
  const isLoading = result?.key !== attempt;
  const application = isLoading ? null : result?.application ?? null;
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    const loadingToast = toast.loading("Checking your application status...");
    apiFetch<unknown>("/api/seller-applications/me")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const status = parseSellerApplication(response.data);
        if (active) setResult({ key: attempt, application: status, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 404) {
          setResult({ key: attempt, application: null, error: null });
          return;
        }
        const message = cause instanceof Error ? cause.message : "Unable to load application status.";
        setResult({ key: attempt, application: null, error: message });
        toast.error(message);
      })
      .finally(() => toast.dismiss(loadingToast));

    return () => {
      active = false;
      toast.dismiss(loadingToast);
    };
  }, [attempt]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 md:py-16">
        <div role="status" aria-label="Checking application status" className="animate-pulse">
          <div className="h-10 w-72 rounded bg-[var(--surface-muted)]" />
          <div className="mt-7 h-28 rounded-2xl bg-[var(--surface-muted)]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 md:py-16">
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-red-700">
          <p>{error}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const currentStatus = application?.status ?? (role === "seller" ? "approved" : null);
  const canApply = role === "buyer" && currentStatus !== "pending" && currentStatus !== "approved";

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      {currentStatus ? (
        <div className="mb-8">
          <ApplicationStatusPanel status={currentStatus} adminNote={application?.adminNote} />
        </div>
      ) : null}
      {canApply ? (
        <SellerApplicationForm onSubmitted={() => setAttempt((value) => value + 1)} />
      ) : null}
    </div>
  );
}

export function SellerApplicationPage() {
  return (
    <AuthGuard roles={["buyer", "seller"]}>
      <SellerApplicationStatusView />
    </AuthGuard>
  );
}
