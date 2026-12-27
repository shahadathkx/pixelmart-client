"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import { DownloadButton } from "@/components/download-button";

type PurchaseProduct = {
  id: string;
  name: string;
  quantity: number;
};

type Purchase = {
  id: string;
  orderId: string;
  date: string;
  products: PurchaseProduct[];
  total: number;
  currency: string;
  paymentStatus: string;
  orderStatus: string;
  transactionId?: string;
  paymentMethod?: string;
};

type Pagination = {
  page: number;
  totalPages: number;
  totalItems?: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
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

function numeric(value: unknown, fallback?: number): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function productsFrom(value: unknown, rowIndex: number): PurchaseProduct[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || !value.every(isJsonRecord)) {
    throw new Error(`The API returned an invalid product list for purchase ${rowIndex + 1}.`);
  }
  return value.map((product, index) => {
    const nested = firstValue(product, "product", "item");
    const details = isJsonRecord(nested) ? nested : product;
    const id = text(firstValue(details, "id", "_id", "productId")) ??
      text(firstValue(product, "productId", "id", "_id"));
    const name = text(firstValue(details, "name", "title", "productName")) ??
      text(firstValue(product, "productName", "name", "title"));
    if (!id || !name) throw new Error(`The API returned an incomplete purchase product (${index + 1}).`);
    return {
      id,
      name,
      quantity: numeric(firstValue(product, "quantity", "count"), 1) ?? 1,
    };
  });
}

function purchasesFrom(value: unknown): Purchase[] {
  const rows = Array.isArray(value)
    ? value
    : isJsonRecord(value)
      ? firstValue(value, "purchases", "items", "results", "orders")
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The API returned an unexpected purchases response.");
  }
  return rows.map((row, index) => {
    const orderId = text(firstValue(row, "orderId", "id", "_id"));
    const id = text(firstValue(row, "id", "_id", "orderId"));
    const date = text(firstValue(row, "createdAt", "purchasedAt", "date", "orderDate"));
    const total = numeric(firstValue(row, "total", "totalAmount", "amount", "finalAmount"));
    if (!id || !orderId || !date || total === undefined) {
      throw new Error(`The API returned an incomplete purchase (${index + 1}).`);
    }
    const payment = firstValue(row, "payment", "transaction");
    const paymentRecord = isJsonRecord(payment) ? payment : undefined;
    return {
      id,
      orderId,
      date,
      products: productsFrom(firstValue(row, "products", "items", "orderItems"), index),
      total,
      currency: text(firstValue(row, "currency", "currencyCode")) ?? "USD",
      paymentStatus: text(firstValue(row, "paymentStatus", "payment_status")) ??
        text(paymentRecord ? firstValue(paymentRecord, "status", "paymentStatus") : undefined) ??
        "Unknown",
      orderStatus: text(firstValue(row, "orderStatus", "status")) ?? "Unknown",
      transactionId: text(firstValue(row, "transactionId", "transaction_id", "paymentIntentId")) ??
        text(paymentRecord ? firstValue(paymentRecord, "transactionId", "id", "reference") : undefined),
      paymentMethod: text(firstValue(row, "paymentMethod")) ??
        text(paymentRecord ? firstValue(paymentRecord, "method", "paymentMethod", "provider") : undefined),
    };
  });
}

function paginationFrom(value: unknown, requestedPage: number): Pagination {
  if (!isJsonRecord(value)) throw new Error("The API response is missing purchase pagination.");
  const page = numeric(firstValue(value, "currentPage", "page"), requestedPage) ?? requestedPage;
  const totalPages = numeric(firstValue(value, "totalPages", "pages"), 1) ?? 1;
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(totalPages) || totalPages < 1) {
    throw new Error("The API returned invalid purchase pagination.");
  }
  const totalItems = numeric(firstValue(value, "totalItems", "total", "count"));
  return {
    page,
    totalPages,
    totalItems,
    hasNextPage: typeof value.hasNextPage === "boolean" ? value.hasNextPage : page < totalPages,
    hasPreviousPage: typeof value.hasPreviousPage === "boolean" ? value.hasPreviousPage : page > 1,
  };
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
}

function PurchaseDetails({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" aria-label="Close purchase details" onClick={onClose} />
      <section role="dialog" aria-modal="true" aria-labelledby="purchase-details-title" className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-eyebrow">Transaction details</p>
            <h2 id="purchase-details-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Order {purchase.orderId}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close purchase details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Date</dt><dd className="mt-1 text-sm font-medium">{formatDate(purchase.date)}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Total</dt><dd className="mt-1 text-sm font-medium">{formatAmount(purchase.total, purchase.currency)}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Payment status</dt><dd className="mt-1 text-sm font-medium">{purchase.paymentStatus}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Order status</dt><dd className="mt-1 text-sm font-medium">{purchase.orderStatus}</dd></div>
          {purchase.transactionId ? <div><dt className="text-xs text-[var(--ink-soft)]">Transaction ID</dt><dd className="mt-1 break-all text-sm font-medium">{purchase.transactionId}</dd></div> : null}
          {purchase.paymentMethod ? <div><dt className="text-xs text-[var(--ink-soft)]">Payment method</dt><dd className="mt-1 text-sm font-medium">{purchase.paymentMethod}</dd></div> : null}
        </dl>
        <h3 className="mt-7 font-semibold">Products</h3>
        {purchase.products.length ? (
          <ul className="mt-2 divide-y divide-[var(--line)]">
            {purchase.products.map((product) => <li key={product.id} className="flex justify-between gap-3 py-3 text-sm"><span>{product.name}</span><span className="shrink-0 text-[var(--ink-soft)]">Qty {product.quantity}</span></li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-[var(--ink-soft)]">No product details were included with this order.</p>}
      </section>
    </div>
  );
}

export function BuyerPurchases() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Purchase | null>(null);
  const requestKey = `${page}:${retry}`;
  const [result, setResult] = useState<{
    key: string;
    purchases: Purchase[];
    pagination: Pagination;
    error?: string;
  } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/buyer/purchases?page=${page}&limit=10`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected purchases response.");
        const purchases = purchasesFrom(response.data);
        const pagination = paginationFrom(response.data.pagination, page);
        if (active) setResult({ key: requestKey, purchases, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your purchases.";
        if (active) {
          setResult({
            key: requestKey,
            purchases: [],
            pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
            error: message,
          });
          toast.error(message);
        }
      });
    return () => {
      active = false;
    };
  }, [page, requestKey]);

  const purchases = loading ? [] : result?.purchases ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm text-[var(--ink-soft)]">View order details and access your digital purchases.</p>
      </div>
      {error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((current) => current + 1)} className="mt-3 font-semibold underline">Try again</button>
        </div>
      ) : loading ? (
        <div role="status" aria-label="Loading purchases" className="space-y-3">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}
        </div>
      ) : purchases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">No purchases yet</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Your completed orders will show up here.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]">
                <tr><th className="px-5 py-4">Order ID</th><th className="px-5 py-4">Date</th><th className="px-5 py-4">Products</th><th className="px-5 py-4">Total</th><th className="px-5 py-4">Payment</th><th className="px-5 py-4">Order</th><th className="px-5 py-4">Downloads</th><th className="px-5 py-4"><span className="sr-only">Details</span></th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {purchases.map((purchase) => (
                  <tr key={purchase.id}>
                    <td className="px-5 py-4 font-medium">{purchase.orderId}</td>
                    <td className="whitespace-nowrap px-5 py-4">{formatDate(purchase.date)}</td>
                    <td className="max-w-56 px-5 py-4"><span className="line-clamp-2">{purchase.products.map((product) => product.name).join(", ") || "Digital products"}</span></td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold">{formatAmount(purchase.total, purchase.currency)}</td>
                    <td className="px-5 py-4">{purchase.paymentStatus}</td>
                    <td className="px-5 py-4">{purchase.orderStatus}</td>
                    <td className="px-5 py-4">
                      {purchase.products.length ? (
                        <div className="space-y-2">
                          {purchase.products.map((product, index) => (
                            <div key={`${product.id}:${index}`}><DownloadButton productId={product.id} /></div>
                          ))}
                        </div>
                      ) : <span className="text-[var(--ink-soft)]">—</span>}
                    </td>
                    <td className="px-5 py-4"><button type="button" onClick={() => setSelected(purchase)} className="font-semibold text-[var(--primary)] hover:underline">Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination ? (
            <nav aria-label="Purchase pages" className="flex items-center justify-center gap-3">
              <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage || loading} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
              <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage || loading} onClick={() => setPage((current) => current + 1)}>Next</button>
            </nav>
          ) : null}
        </>
      )}
      {selected ? <PurchaseDetails purchase={selected} onClose={() => setSelected(null)} /> : null}
    </section>
  );
}
