"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import {
  adminFirst,
  adminNumber,
  adminPagination,
  adminRecords,
  adminText,
  formatAdminDate,
  formatAdminMoney,
  type AdminPagination,
} from "@/lib/admin-data";

type Payment = {
  id: string;
  transactionId: string;
  orderId?: string;
  buyerEmail?: string;
  amount: number;
  currency: string;
  status: string;
  provider?: string;
  date: string;
  validation: { label: string; value: string }[];
};

const validationKeys = [
  "isValid", "valid", "verified", "status", "code", "message", "reason",
  "responseCode", "providerReference", "checkedAt", "validatedAt", "amount", "currency",
];

function validationDetails(value: unknown): Payment["validation"] {
  if (typeof value === "string" && value.trim()) return [{ label: "Details", value: value.trim() }];
  if (!isJsonRecord(value)) return [];
  return validationKeys.flatMap((key) => {
    const item = value[key];
    if (item === undefined || item === null) return [];
    if (typeof item !== "string" && typeof item !== "number" && typeof item !== "boolean") return [];
    return [{ label: key.replace(/([A-Z])/g, " $1"), value: String(item) }];
  });
}

function paymentsFrom(data: unknown): Payment[] {
  return adminRecords(data, "payments", "transactions").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id", "paymentId", "transactionId"));
    const transactionId = adminText(adminFirst(record, "transactionId", "paymentIntentId", "reference", "id"));
    const amount = adminNumber(adminFirst(record, "amount", "total", "grossAmount"));
    if (!id || !transactionId || amount === undefined) throw new Error(`The API returned an incomplete payment (${index + 1}).`);
    const validation = adminFirst(record, "validationDetails", "validation", "verification");
    const buyer = adminFirst(record, "buyer", "user", "customer");
    const buyerRecord = isJsonRecord(buyer) ? buyer : undefined;
    return {
      id,
      transactionId,
      orderId: adminText(adminFirst(record, "orderId", "orderNumber")),
      buyerEmail: adminText(adminFirst(record, "buyerEmail", "customerEmail")) ??
        adminText(buyerRecord ? adminFirst(buyerRecord, "email") : undefined),
      amount,
      currency: adminText(adminFirst(record, "currency", "currencyCode")) ?? "USD",
      status: adminText(adminFirst(record, "status", "paymentStatus")) ?? "unknown",
      provider: adminText(adminFirst(record, "provider", "paymentMethod", "gateway")),
      date: adminText(adminFirst(record, "createdAt", "date", "paidAt")) ?? "",
      validation: validationDetails(validation),
    };
  });
}

function PaymentDetails({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close payment details" />
      <section role="dialog" aria-modal="true" aria-labelledby="admin-payment-title" className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><p className="section-eyebrow">Payment validation</p><h2 id="admin-payment-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Transaction details</h2></div><button type="button" onClick={onClose} aria-label="Close payment details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button></div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Transaction ID</dt><dd className="mt-1 break-all text-sm font-medium">{payment.transactionId}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Order ID</dt><dd className="mt-1 text-sm font-medium">{payment.orderId ?? "—"}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Buyer email</dt><dd className="mt-1 break-all text-sm font-medium">{payment.buyerEmail ?? "—"}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Amount</dt><dd className="mt-1 text-sm font-medium">{formatAdminMoney(payment.amount, payment.currency)}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{payment.status}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Provider</dt><dd className="mt-1 text-sm font-medium">{payment.provider ?? "—"}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Date</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(payment.date)}</dd></div>
        </dl>
        <section className="mt-7 border-t border-[var(--line)] pt-5">
          <h3 className="font-semibold">Validation details</h3>
          {payment.validation.length ? <dl className="mt-3 grid gap-3 sm:grid-cols-2">{payment.validation.map((item) => <div key={item.label}><dt className="text-xs capitalize text-[var(--ink-soft)]">{item.label}</dt><dd className="mt-1 break-words text-sm">{item.value}</dd></div>)}</dl> : <p className="mt-2 text-sm text-[var(--ink-soft)]">No validation details were returned.</p>}
        </section>
      </section>
    </div>
  );
}

export function AdminPayments() {
  const [page, setPage] = useState(1);
  const [transactionInput, setTransactionInput] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Payment | null>(null);
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (transactionId) params.set("transactionId", transactionId);
    if (status) params.set("status", status);
    return params.toString();
  }, [page, status, transactionId]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; payments: Payment[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/payments?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const payments = paymentsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected payments response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, payments, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load payments.";
        if (active) {
          setResult({ key: requestKey, payments: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const payments = loading ? [] : result?.payments ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  return (
    <section className="space-y-5">
      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setTransactionId(transactionInput.trim()); }} className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 sm:grid-cols-[minmax(14rem,1fr)_13rem_auto]">
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Transaction ID<input type="search" value={transactionInput} onChange={(event) => setTransactionInput(event.target.value)} placeholder="Search a payment reference" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--foreground)]" /></label>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Payment status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option>{["pending", "succeeded", "failed", "refunded", "cancelled"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <button type="submit" className="pm-button pm-button-primary self-end">Search</button>
      </form>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading payments" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && payments.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No payments match these filters.</p> : null}
      {!loading && payments.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Transaction ID</th><th className="px-4 py-4">Order</th><th className="px-4 py-4">Buyer</th><th className="px-4 py-4">Date</th><th className="px-4 py-4">Amount</th><th className="px-4 py-4">Status</th><th className="px-4 py-4"><span className="sr-only">Details</span></th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{payments.map((payment) => <tr key={payment.id}>
              <td className="max-w-56 truncate px-4 py-4 font-medium">{payment.transactionId}</td>
              <td className="px-4 py-4">{payment.orderId ?? "—"}</td>
              <td className="px-4 py-4">{payment.buyerEmail ?? "—"}</td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminDate(payment.date)}</td>
              <td className="whitespace-nowrap px-4 py-4 font-semibold">{formatAdminMoney(payment.amount, payment.currency)}</td>
              <td className="px-4 py-4 capitalize">{payment.status}</td>
              <td className="px-4 py-4"><button type="button" onClick={() => setSelected(payment)} className="font-semibold text-[var(--primary)] hover:underline">Details</button></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Payment pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <PaymentDetails payment={selected} onClose={() => setSelected(null)} /> : null}
    </section>
  );
}
