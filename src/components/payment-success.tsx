"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";

type DownloadLink = {
  label: string;
  url: string;
};

type VerificationState =
  | { key: string; status: "loading" }
  | { key: string; status: "success"; downloads: DownloadLink[] }
  | { key: string; status: "pending" }
  | { key: string; status: "failed"; message: string }
  | { key: string; status: "error"; message: string };

function paymentStatus(data: unknown): string {
  if (!isJsonRecord(data)) return "";
  const order = isJsonRecord(data.order) ? data.order : undefined;
  const payment = isJsonRecord(data.payment) ? data.payment : undefined;
  const status =
    data.paymentStatus ??
    data.status ??
    order?.paymentStatus ??
    order?.status ??
    payment?.status;
  return typeof status === "string" ? status.toLowerCase() : "";
}

function downloadLinks(data: unknown): DownloadLink[] {
  if (!isJsonRecord(data)) return [];
  const order = isJsonRecord(data.order) ? data.order : undefined;
  const rawDownloads = data.downloads ?? order?.downloads;
  const values = Array.isArray(rawDownloads)
    ? rawDownloads
    : isJsonRecord(rawDownloads)
      ? Object.values(rawDownloads)
      : [];

  return values.flatMap((entry, index) => {
    if (!isJsonRecord(entry)) return [];
    const rawUrl = entry.downloadUrl ?? entry.url ?? entry.href;
    if (typeof rawUrl !== "string") return [];
    let url = rawUrl;
    if (rawUrl.startsWith("//")) return [];
    if (!rawUrl.startsWith("/")) {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== "https:") return [];
        url = parsed.toString();
      } catch {
        return [];
      }
    }
    const name = entry.productName ?? entry.name ?? entry.title;
    return [{
      label: typeof name === "string" && name.trim() ? name : `Download ${index + 1}`,
      url,
    }];
  });
}

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

export function PaymentSuccess({ sessionId }: { sessionId?: string }) {
  const [result, setResult] = useState<VerificationState | null>(null);
  const requestKey = sessionId ?? "missing-session";
  const status = !sessionId
    ? "error"
    : result?.key === requestKey
      ? result.status
      : "loading";

  useEffect(() => {
    let active = true;
    const loadingToast = toast.loading("Verifying your payment...");
    if (!sessionId) {
      const message = "The payment session could not be found.";
      toast.dismiss(loadingToast);
      toast.error(message);
      return () => {
        active = false;
        toast.dismiss(loadingToast);
      };
    }
    const activeSessionId = sessionId;

    async function verifyPayment() {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          const response = await apiFetch<unknown>(
            `/api/checkout/verify?sessionId=${encodeURIComponent(activeSessionId)}`,
          );
          if (!response.success) throw new Error(response.message);
          const state = paymentStatus(response.data);
          if (["paid", "complete", "completed", "succeeded", "success", "verified"].includes(state)) {
            if (active) {
              setResult({
                key: requestKey,
                status: "success",
                downloads: downloadLinks(response.data),
              });
              toast.success("Payment verified.");
            }
            return;
          }
          if (["failed", "canceled", "cancelled", "unpaid"].includes(state)) {
            const message = "The payment could not be completed.";
            if (active) {
              setResult({ key: requestKey, status: "failed", message });
              toast.error(message);
            }
            return;
          }
          if (!["pending", "processing", "created", ""].includes(state)) {
            throw new Error("The payment verification response had an unknown status.");
          }
          if (attempt < 4) await delay(1000);
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : "Unable to verify your payment.";
          if (active) {
            setResult({ key: requestKey, status: "error", message });
            toast.error(message);
          }
          return;
        }
      }
      if (active) {
        setResult({ key: requestKey, status: "pending" });
        toast.error("Your payment is still processing. Refresh this page shortly.");
      }
    }

    void verifyPayment().finally(() => toast.dismiss(loadingToast));
    return () => {
      active = false;
      toast.dismiss(loadingToast);
    };
  }, [requestKey, sessionId]);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 sm:px-8 md:py-24">
      {status === "loading" ? (
        <div role="status" aria-label="Verifying payment" className="rounded-3xl border border-[var(--line)] bg-white p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--primary)]" />
          <h1 className="mt-5 font-[family-name:var(--font-heading)] text-2xl font-semibold">Verifying your payment</h1>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">This may take a few seconds.</p>
        </div>
      ) : status === "success" && result?.status === "success" ? (
        <section className="rounded-3xl border border-[var(--line)] bg-white p-8">
          <p className="section-eyebrow">Payment complete</p>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-semibold">Thanks for your purchase!</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">Your payment has been verified.</p>
          {result.downloads.length > 0 ? (
            <div className="mt-7">
              <h2 className="font-semibold">Your downloads</h2>
              <ul className="mt-3 space-y-2">
                {result.downloads.map((download) => (
                  <li key={`${download.url}:${download.label}`}>
                    <a href={download.url} className="pm-link font-semibold text-[var(--primary)] hover:underline">
                      Download {download.label} <span aria-hidden="true">↓</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-5 text-sm text-[var(--ink-soft)]">
              Your purchase is confirmed. Your download links will appear in your buyer dashboard.
            </p>
          )}
          <Link href="/dashboard/buyer" className="pm-button pm-button-primary mt-7">View buyer dashboard</Link>
        </section>
      ) : status === "pending" ? (
        <section className="rounded-3xl border border-amber-200 bg-white p-8">
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Payment is still processing</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">We checked several times, but the provider has not confirmed the result yet.</p>
          <button type="button" className="pm-button pm-button-outline mt-6" onClick={() => window.location.reload()}>
            Check again
          </button>
        </section>
      ) : (
        <section role="alert" className="rounded-3xl border border-red-200 bg-white p-8">
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">We couldn’t verify the payment</h1>
          <p className="mt-3 text-sm leading-6 text-red-700">
            {result?.status === "failed" || result?.status === "error"
              ? result.message
              : sessionId
                ? "Please check your purchases again shortly."
                : "The payment session could not be found."}
          </p>
          <Link href="/cart" className="pm-button pm-button-outline mt-6">Return to cart</Link>
        </section>
      )}
    </div>
  );
}
