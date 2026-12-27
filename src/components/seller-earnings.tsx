"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import { firstValue, sellerNumber, sellerRecords, sellerText } from "@/lib/seller-data";

type EarningEntry = {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  reference?: string;
};

type EarningsData = {
  currency: string;
  totals: { label: string; value?: number }[];
  history: EarningEntry[];
};

function earningsFrom(data: unknown): EarningsData {
  if (!isJsonRecord(data)) throw new Error("The API returned an unexpected earnings response.");
  const summary = isJsonRecord(data.totals)
    ? data.totals
    : isJsonRecord(data.summary)
      ? data.summary
      : data;
  const currency = sellerText(firstValue(summary, "currency", "currencyCode")) ??
    sellerText(firstValue(data, "currency", "currencyCode")) ??
    "USD";
  const totals = [
    { label: "Total earnings", value: sellerNumber(firstValue(summary, "totalEarnings", "total", "lifetime")) },
    { label: "Available balance", value: sellerNumber(firstValue(summary, "availableBalance", "available", "withdrawable")) },
    { label: "Pending balance", value: sellerNumber(firstValue(summary, "pendingBalance", "pending", "processing")) },
    { label: "Paid out", value: sellerNumber(firstValue(summary, "paidOut", "totalPaid", "paid")) },
  ];
  const historyData = firstValue(data, "history", "earningsHistory", "transactions", "items");
  const history = historyData === undefined || historyData === null
    ? []
    : sellerRecords(historyData).map((record, index) => {
        const id = sellerText(firstValue(record, "id", "_id", "transactionId", "reference"));
        const amount = sellerNumber(firstValue(record, "amount", "netAmount", "earnings", "net"));
        if (!id || amount === undefined) throw new Error(`The API returned an incomplete earnings entry (${index + 1}).`);
        return {
          id,
          date: sellerText(firstValue(record, "createdAt", "date", "paidAt")) ?? "",
          description: sellerText(firstValue(record, "description", "productName", "type", "source")) ?? "Earnings",
          amount,
          currency: sellerText(firstValue(record, "currency", "currencyCode")) ?? currency,
          status: sellerText(firstValue(record, "status", "payoutStatus")) ?? "Completed",
          reference: sellerText(firstValue(record, "reference", "transactionId")),
        };
      });
  return { currency, totals, history };
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

function dateLabel(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function SellerEarnings() {
  const [result, setResult] = useState<{ data?: EarningsData; error?: string } | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/seller/earnings")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const data = earningsFrom(response.data);
        if (active) setResult({ data });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load earnings.";
        if (active) {
          setResult({ error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, []);

  if (!result) return <div role="status" aria-label="Loading earnings" className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div>
    <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
  </div>;
  if (result.error || !result.data) return <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{result.error}</div>;

  const { data } = result;
  return (
    <div className="space-y-6">
      <p className="text-sm text-[var(--ink-soft)]">Your seller balance and the history of earnings recorded for your shop.</p>
      <section aria-label="Earnings totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.totals.map((total) => <article key={total.label} className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <p className="text-sm text-[var(--ink-soft)]">{total.label}</p>
          <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-semibold">{total.value === undefined ? "—" : money(total.value, data.currency)}</p>
        </article>)}
      </section>
      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Earnings history</h2>
        {data.history.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">Your earnings history will appear here.</p> : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Date</th><th className="px-4 py-4">Description</th><th className="px-4 py-4">Reference</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Amount</th></tr></thead>
              <tbody className="divide-y divide-[var(--line)]">{data.history.map((entry) => <tr key={entry.id}>
                <td className="whitespace-nowrap px-4 py-4">{dateLabel(entry.date)}</td>
                <td className="px-4 py-4 font-medium">{entry.description}</td>
                <td className="px-4 py-4">{entry.reference ?? "—"}</td>
                <td className="px-4 py-4 capitalize">{entry.status}</td>
                <td className="whitespace-nowrap px-4 py-4 font-semibold text-emerald-800">{money(entry.amount, entry.currency)}</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
