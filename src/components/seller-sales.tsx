"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import {
  firstValue,
  sellerNumber,
  sellerPagination,
  sellerRecords,
  sellerText,
  type SellerPagination,
} from "@/lib/seller-data";

type Sale = {
  id: string;
  orderId: string;
  product: string;
  date: string;
  quantity: number;
  gross: number;
  commission: number;
  net: number;
  currency: string;
  status: string;
};

function salesFrom(data: unknown): Sale[] {
  return sellerRecords(data, "sales", "transactions").map((record, index) => {
    const id = sellerText(firstValue(record, "id", "_id", "saleId"));
    const orderId = sellerText(firstValue(record, "orderId", "order", "transactionId")) ?? id;
    const product = firstValue(record, "product", "item");
    const productName = sellerText(firstValue(record, "productName", "name")) ??
      sellerText(product);
    const gross = sellerNumber(firstValue(record, "gross", "grossAmount", "subtotal", "amount"));
    const commission = sellerNumber(firstValue(record, "commission", "commissionAmount", "platformFee"));
    const net = sellerNumber(firstValue(record, "net", "netAmount", "sellerEarnings", "earnings"));
    if (!id || !productName || gross === undefined || commission === undefined || net === undefined) {
      throw new Error(`The API returned an incomplete sale (${index + 1}).`);
    }
    return {
      id,
      orderId: orderId ?? "—",
      product: productName,
      date: sellerText(firstValue(record, "createdAt", "date", "soldAt")) ?? "",
      quantity: sellerNumber(firstValue(record, "quantity", "units")) ?? 1,
      gross,
      commission,
      net,
      currency: sellerText(firstValue(record, "currency", "currencyCode")) ?? "USD",
      status: sellerText(firstValue(record, "status", "paymentStatus")) ?? "Completed",
    };
  });
}

function amount(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}

function dateLabel(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function SellerSales() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const requestKey = `${page}:${retry}`;
  const [result, setResult] = useState<{
    key: string;
    sales: Sale[];
    pagination: SellerPagination;
    error?: string;
  } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/seller/sales?page=${page}&limit=10`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const sales = salesFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected sales response.");
        const pagination = sellerPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, sales, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load sales.";
        if (active) {
          setResult({
            key: requestKey,
            sales: [],
            pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
            error: message,
          });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, requestKey]);

  const sales = loading ? [] : result?.sales ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  return (
    <section className="space-y-5">
      <p className="text-sm text-[var(--ink-soft)]">A transaction-level breakdown of gross sales, marketplace commission, and your net earnings.</p>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading sales" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && sales.length === 0 ? <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center"><h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">No sales yet</h2><p className="mt-2 text-sm text-[var(--ink-soft)]">Completed sales will be listed here.</p></div> : null}
      {!loading && sales.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Date</th><th className="px-4 py-4">Order</th><th className="px-4 py-4">Product</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Gross</th><th className="px-4 py-4">Commission</th><th className="px-4 py-4">Net</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">
              {sales.map((sale) => <tr key={sale.id}>
                <td className="whitespace-nowrap px-4 py-4">{dateLabel(sale.date)}</td>
                <td className="px-4 py-4 font-medium">{sale.orderId}</td>
                <td className="px-4 py-4"><span className="block font-medium">{sale.product}</span>{sale.quantity > 1 ? <span className="text-xs text-[var(--ink-soft)]">Qty {sale.quantity}</span> : null}</td>
                <td className="px-4 py-4 capitalize">{sale.status}</td>
                <td className="whitespace-nowrap px-4 py-4">{amount(sale.gross, sale.currency)}</td>
                <td className="whitespace-nowrap px-4 py-4 text-red-700">−{amount(sale.commission, sale.currency)}</td>
                <td className="whitespace-nowrap px-4 py-4 font-semibold text-emerald-800">{amount(sale.net, sale.currency)}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Seller sales pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
    </section>
  );
}
