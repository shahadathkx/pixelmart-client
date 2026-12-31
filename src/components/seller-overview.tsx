"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { firstValue, sellerNumber, sellerText } from "@/lib/seller-data";
import { isJsonRecord } from "@/lib/commerce-data";

type Month = { month: string; value: number };
type BestSeller = { id: string; name: string; sales: number; earnings?: number };
type Overview = {
  currency: string;
  counts: { label: string; count?: number }[];
  sales?: number;
  earnings?: number;
  rating?: number;
  monthlySales: Month[];
  monthlyEarnings: Month[];
  bestSellers: BestSeller[];
};

const statuses = [
  { label: "Approved", aliases: ["approved", "approvedCount", "approvedProducts"] },
  { label: "Pending", aliases: ["pending", "pendingCount", "pendingProducts"] },
  { label: "Rejected", aliases: ["rejected", "rejectedCount", "rejectedProducts"] },
  { label: "Archived", aliases: ["archived", "archivedCount", "archivedProducts"] },
];

function monthLabel(value: unknown, index: number) {
  const label = sellerText(value);
  return label ?? `Month ${index + 1}`;
}

function chartValues(value: unknown, measureKeys: string[]): Month[] {
  if (!Array.isArray(value) || !value.every(isJsonRecord)) {
    if (value === undefined || value === null) return [];
    throw new Error("The API returned invalid monthly chart data.");
  }
  return value.map((record, index) => {
    const amount = sellerNumber(firstValue(record, ...measureKeys));
    if (amount === undefined) throw new Error(`The API returned invalid monthly data (${index + 1}).`);
    return {
      month: monthLabel(firstValue(record, "month", "label", "period", "date"), index),
      value: amount,
    };
  });
}

function overviewFrom(data: unknown): Overview {
  if (!isJsonRecord(data)) throw new Error("The API returned an unexpected seller stats response.");
  const stats = isJsonRecord(data.stats) ? data.stats : data;
  const rawCounts = firstValue(stats, "productCounts", "productsByStatus", "statusCounts");
  const countsRecord = isJsonRecord(rawCounts) ? rawCounts : stats;
  const counts = statuses.map(({ label, aliases }) => ({
    label,
    count: sellerNumber(firstValue(countsRecord, ...aliases)),
  }));
  const currency = sellerText(firstValue(stats, "currency", "currencyCode")) ?? "USD";
  const monthly = firstValue(stats, "monthly", "monthlyStats", "monthlyBreakdown");
  const monthlyRecords = Array.isArray(monthly) ? monthly : [];
  const salesData = firstValue(stats, "monthlySales", "salesByMonth") ??
    (monthlyRecords.length ? monthlyRecords : undefined);
  const earningsData = firstValue(stats, "monthlyEarnings", "earningsByMonth") ??
    (monthlyRecords.length ? monthlyRecords : undefined);
  const bestSellerRows = firstValue(stats, "bestSellers", "topProducts", "bestSellingProducts");
  if (bestSellerRows !== undefined && (!Array.isArray(bestSellerRows) || !bestSellerRows.every(isJsonRecord))) {
    throw new Error("The API returned invalid best seller data.");
  }
  const bestSellers = (bestSellerRows ?? []).map((product, index) => {
    const id = sellerText(firstValue(product, "id", "_id", "productId"));
    const name = sellerText(firstValue(product, "name", "title", "productName"));
    const sales = sellerNumber(firstValue(product, "sales", "salesCount", "unitsSold", "count"));
    if (!id || !name || sales === undefined) {
      throw new Error(`The API returned an incomplete best seller (${index + 1}).`);
    }
    return {
      id,
      name,
      sales,
      earnings: sellerNumber(firstValue(product, "earnings", "revenue", "netEarnings")),
    };
  });

  return {
    currency,
    counts,
    sales: sellerNumber(firstValue(stats, "totalSales", "salesCount", "unitsSold")),
    earnings: sellerNumber(firstValue(stats, "totalEarnings", "earnings", "netEarnings")),
    rating: sellerNumber(firstValue(stats, "averageRating", "avgRating", "rating")),
    monthlySales: chartValues(salesData, ["sales", "salesCount", "unitsSold", "count"]),
    monthlyEarnings: chartValues(earningsData, ["earnings", "revenue", "netEarnings", "amount"]),
    bestSellers,
  };
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

function SalesChart({ title, data, currency, color, valueLabel }: {
  title: string;
  data: Month[];
  currency?: string;
  color: string;
  valueLabel: string;
}) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
      <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">{title}</h2>
      {data.length ? (
        <div className="mt-4 h-64 w-full" role="img" aria-label={`${title} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(value: number) => currency ? money(value, currency) : String(value)} width={78} />
              <Tooltip formatter={(value) => [currency ? money(Number(value), currency) : value, valueLabel]} />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : <p className="mt-8 rounded-xl bg-[var(--surface-muted)] px-4 py-8 text-center text-sm text-[var(--ink-soft)]">No monthly data available yet.</p>}
    </section>
  );
}

export function SellerOverview() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ data?: Overview; error?: string } | null>(null);

  function retry() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/seller/stats")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const data = overviewFrom(response.data);
        if (active) setResult({ data });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load seller dashboard stats.";
        if (active) {
          setResult({ error: message });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (!result) {
    return <div role="status" aria-label="Loading seller dashboard" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div>
      <div className="grid gap-5 lg:grid-cols-2">{[0, 1].map((item) => <div key={item} className="h-80 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div>
    </div>;
  }
  if (result.error || !result.data) {
    return (
      <div className="space-y-5">
        <div aria-label="Seller statistics unavailable" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
        </div>
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
          <p>{result.error ?? "Unable to load seller dashboard stats."}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={retry}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { data } = result;
  const cards = [
    { label: "Total sales", value: data.sales === undefined ? "—" : new Intl.NumberFormat().format(data.sales) },
    { label: "Total earnings", value: data.earnings === undefined ? "—" : money(data.earnings, data.currency) },
    { label: "Average rating", value: data.rating === undefined ? "—" : `${data.rating.toFixed(1)} / 5` },
    { label: "Approved products", value: data.counts.find((count) => count.label === "Approved")?.count ?? "—" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => <article key={card.label} className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <p className="text-sm text-[var(--ink-soft)]">{card.label}</p>
          <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-semibold">{card.value}</p>
        </article>)}
      </div>

      <section aria-label="Product counts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.counts.map((status) => <div key={status.label} className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)] px-4 py-3 text-sm">
          <span>{status.label} products</span><strong>{status.count ?? "—"}</strong>
        </div>)}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <SalesChart title="Monthly sales" data={data.monthlySales} color="var(--primary)" valueLabel="Sales" />
        <SalesChart title="Monthly earnings" data={data.monthlyEarnings} currency={data.currency} color="#17a673" valueLabel="Earnings" />
      </div>

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Best sellers</h2>
          <Link href="/dashboard/seller/products" className="text-sm font-semibold text-[var(--primary)] hover:underline">Manage products</Link>
        </div>
        {data.bestSellers.length ? <ol className="mt-4 divide-y divide-[var(--line)]">
          {data.bestSellers.map((product) => <li key={product.id} className="flex items-center justify-between gap-3 py-3">
            <Link href={`/products/${encodeURIComponent(product.id)}`} className="truncate text-sm font-semibold hover:text-[var(--primary)]">{product.name}</Link>
            <span className="shrink-0 text-right text-xs text-[var(--ink-soft)]">{product.sales} sales{product.earnings === undefined ? "" : ` · ${money(product.earnings, data.currency)}`}</span>
          </li>)}
        </ol> : <p className="mt-4 text-sm text-[var(--ink-soft)]">Sales data will appear here after your products sell.</p>}
      </section>
    </div>
  );
}
