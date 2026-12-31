"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";

type SummaryItem = {
  id: string;
  title: string;
  date?: string;
  amount?: number;
  url?: string;
};

type OverviewData = {
  currency: string;
  stats: { label: string; value: string }[];
  purchases: SummaryItem[];
  downloads: SummaryItem[];
};

function firstValue(record: Record<string, unknown>, ...keys: string[]) {
  return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null);
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (isJsonRecord(value)) return text(firstValue(value, "name", "title", "label"));
  return undefined;
}

function number(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function itemList(value: unknown, key: string): SummaryItem[] {
  if (!Array.isArray(value) || !value.every(isJsonRecord)) {
    if (value === undefined || value === null) return [];
    throw new Error(`The API returned an invalid ${key} list.`);
  }
  return value.map((record, index) => {
    const id = text(firstValue(record, "id", "_id", "orderId", "productId", "downloadId"));
    const product = firstValue(record, "product", "item");
    const title =
      text(firstValue(record, "productName", "name", "title")) ??
      text(firstValue(record, "fileName", "filename")) ??
      (isJsonRecord(product) ? text(firstValue(product, "name", "title")) : undefined);
    if (!id) throw new Error(`The API returned an incomplete ${key} item (${index + 1}).`);
    const date = text(firstValue(record, "createdAt", "purchasedAt", "updatedAt", "date"));
    const url = text(firstValue(record, "downloadUrl", "url", "href"));
    return {
      id,
      title: title ?? (key === "downloads" ? `Download ${index + 1}` : `Order ${id}`),
      date,
      amount: number(firstValue(record, "total", "amount", "price")),
      url,
    };
  });
}

function overviewFrom(data: unknown): OverviewData {
  if (!isJsonRecord(data)) throw new Error("The API returned an unexpected buyer stats response.");
  const stats = isJsonRecord(data.stats) ? data.stats : data;
  const currency = text(firstValue(stats, "currency", "currencyCode")) ??
    text(firstValue(data, "currency", "currencyCode")) ??
    "USD";
  const definitions = [
    { label: "Purchases", keys: ["totalPurchases", "purchasesCount", "purchaseCount", "totalOrders"] },
    { label: "Total spent", keys: ["totalSpent", "amountSpent", "spent"] },
    { label: "Downloads", keys: ["totalDownloads", "downloadsCount", "downloadCount"] },
    { label: "Reviews", keys: ["totalReviews", "reviewsCount", "reviewCount"] },
  ];
  const summaryStats = definitions.map(({ label, keys }) => {
    const value = firstValue(stats, ...keys);
    const parsed = number(value);
    const formatted =
      parsed === undefined
        ? "—"
        : label === "Total spent"
          ? new Intl.NumberFormat(undefined, { style: "currency", currency }).format(parsed)
          : new Intl.NumberFormat().format(parsed);
    return { label, value: formatted };
  });

  return {
    currency,
    stats: summaryStats,
    purchases: itemList(
      firstValue(data, "recentPurchases", "purchases") ?? firstValue(stats, "recentPurchases", "purchases"),
      "purchases",
    ),
    downloads: itemList(
      firstValue(data, "recentDownloads", "downloads") ?? firstValue(stats, "recentDownloads", "downloads"),
      "downloads",
    ),
  };
}

function formattedDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function BuyerOverview() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ data?: OverviewData; error?: string } | null>(null);

  function retry() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/buyer/stats")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const data = overviewFrom(response.data);
        if (active) setResult({ data });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your dashboard.";
        if (active) {
          setResult({ error: message });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (!result) {
    return (
      <div role="status" aria-label="Loading buyer dashboard" className="space-y-7">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {[0, 1].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
        </div>
      </div>
    );
  }

  if (result.error || !result.data) {
    return (
      <div className="space-y-5">
        <div aria-label="Buyer statistics unavailable" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
        </div>
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
          <p>{result.error ?? "Unable to load your dashboard."}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={retry}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { data } = result;

  return (
    <div className="space-y-8">
      <p className="text-sm text-[var(--ink-soft)]">A quick look at your purchases, downloads, and reviews.</p>
      <section aria-label="Buyer statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.stats.map((stat) => (
          <article key={stat.label} className="rounded-2xl border border-[var(--line)] bg-white p-5">
            <p className="text-sm text-[var(--ink-soft)]">{stat.label}</p>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-semibold">{stat.value}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Recent purchases</h2>
            <Link href="/dashboard/buyer/purchases" className="text-sm font-semibold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          {data.purchases.length ? (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {data.purchases.slice(0, 5).map((purchase) => (
                <li key={purchase.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{purchase.title}</span>
                    {purchase.date ? <span className="mt-1 block text-xs text-[var(--ink-soft)]">{formattedDate(purchase.date)}</span> : null}
                  </span>
                  {purchase.amount !== undefined ? (
                    <span className="shrink-0 text-sm font-semibold">
                      {new Intl.NumberFormat(undefined, { style: "currency", currency: data.currency }).format(purchase.amount)}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-[var(--ink-soft)]">Your recent purchases will appear here.</p>}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Recent downloads</h2>
            <Link href="/dashboard/buyer/purchases" className="text-sm font-semibold text-[var(--primary)] hover:underline">Manage downloads</Link>
          </div>
          {data.downloads.length ? (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {data.downloads.slice(0, 5).map((download) => (
                <li key={download.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{download.title}</span>
                    {download.date ? <span className="mt-1 block text-xs text-[var(--ink-soft)]">{formattedDate(download.date)}</span> : null}
                  </span>
                  {download.url ? <a href={download.url} className="shrink-0 text-sm font-semibold text-[var(--primary)] hover:underline">Download</a> : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-[var(--ink-soft)]">Your recent downloads will appear here.</p>}
        </section>
      </div>
    </div>
  );
}
