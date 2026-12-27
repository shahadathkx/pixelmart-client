"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import {
  adminFirst,
  adminNumber,
  adminPagination,
  adminQuery,
  adminRecords,
  adminText,
  formatAdminDate,
  formatAdminMoney,
  type AdminPagination,
} from "@/lib/admin-data";

type OrderProduct = { id: string; name: string; quantity: number; amount?: number };
type Order = {
  id: string;
  orderId: string;
  buyerName: string;
  buyerEmail: string;
  date: string;
  total: number;
  currency: string;
  paymentStatus: string;
  orderStatus: string;
  transactionId?: string;
  paymentMethod?: string;
  products: OrderProduct[];
};

function orderProducts(value: unknown): OrderProduct[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || !value.every(isJsonRecord)) throw new Error("The API returned invalid order products.");
  return value.map((record, index) => {
    const nested = adminFirst(record, "product", "item");
    const product = isJsonRecord(nested) ? nested : record;
    const id = adminText(adminFirst(product, "id", "_id", "productId")) ?? `${index}`;
    const name = adminText(adminFirst(product, "name", "title", "productName")) ??
      adminText(adminFirst(record, "productName", "name", "title"));
    if (!name) throw new Error(`The API returned an unnamed order product (${index + 1}).`);
    return {
      id,
      name,
      quantity: adminNumber(adminFirst(record, "quantity", "count")) ?? 1,
      amount: adminNumber(adminFirst(record, "total", "amount", "price")),
    };
  });
}

function ordersFrom(data: unknown): Order[] {
  return adminRecords(data, "orders").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id", "orderId"));
    const orderId = adminText(adminFirst(record, "orderId", "number", "id", "_id"));
    const buyerValue = adminFirst(record, "buyer", "user", "customer");
    const buyer = isJsonRecord(buyerValue) ? buyerValue : undefined;
    const buyerEmail = adminText(adminFirst(record, "buyerEmail", "customerEmail", "email")) ??
      adminText(buyer ? adminFirst(buyer, "email") : undefined);
    const total = adminNumber(adminFirst(record, "total", "totalAmount", "finalAmount", "amount"));
    if (!id || !orderId || !buyerEmail || total === undefined) {
      throw new Error(`The API returned an incomplete order (${index + 1}).`);
    }
    return {
      id,
      orderId,
      buyerName: adminText(adminFirst(record, "buyerName", "customerName")) ??
        adminText(buyer ? adminFirst(buyer, "name", "displayName") : undefined) ??
        buyerEmail,
      buyerEmail,
      date: adminText(adminFirst(record, "createdAt", "date", "orderedAt")) ?? "",
      total,
      currency: adminText(adminFirst(record, "currency", "currencyCode")) ?? "USD",
      paymentStatus: adminText(adminFirst(record, "paymentStatus", "payment_status")) ?? "Unknown",
      orderStatus: adminText(adminFirst(record, "orderStatus", "status")) ?? "Unknown",
      transactionId: adminText(adminFirst(record, "transactionId", "paymentIntentId")),
      paymentMethod: adminText(adminFirst(record, "paymentMethod", "provider")),
      products: orderProducts(adminFirst(record, "products", "items", "orderItems")),
    };
  });
}

function OrderDetails({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close order details" />
      <section role="dialog" aria-modal="true" aria-labelledby="admin-order-title" className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><p className="section-eyebrow">Order details</p><h2 id="admin-order-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{order.orderId}</h2></div><button type="button" onClick={onClose} aria-label="Close order details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button></div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Buyer</dt><dd className="mt-1 text-sm font-medium">{order.buyerName} · {order.buyerEmail}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Date</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(order.date)}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Order status</dt><dd className="mt-1 text-sm font-medium capitalize">{order.orderStatus}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Payment status</dt><dd className="mt-1 text-sm font-medium capitalize">{order.paymentStatus}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Payment method</dt><dd className="mt-1 text-sm font-medium">{order.paymentMethod ?? "—"}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Transaction ID</dt><dd className="mt-1 break-all text-sm font-medium">{order.transactionId ?? "—"}</dd></div>
        </dl>
        <h3 className="mt-7 font-semibold">Items</h3>
        {order.products.length ? <ul className="mt-2 divide-y divide-[var(--line)]">{order.products.map((product) => <li key={product.id} className="flex justify-between gap-3 py-3 text-sm"><span>{product.name} <span className="text-[var(--ink-soft)]">× {product.quantity}</span></span><span className="shrink-0">{product.amount === undefined ? "" : formatAdminMoney(product.amount, order.currency)}</span></li>)}</ul> : <p className="mt-2 text-sm text-[var(--ink-soft)]">No line items were included.</p>}
        <div className="mt-4 flex justify-between border-t border-[var(--line)] pt-4 font-semibold"><span>Order total</span><span>{formatAdminMoney(order.total, order.currency)}</span></div>
      </section>
    </div>
  );
}

export function AdminOrders() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Order | null>(null);
  const query = useMemo(() => adminQuery(page, { q: search, status }), [page, search, status]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; orders: Order[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/orders?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const orders = ordersFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected orders response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, orders, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load orders.";
        if (active) {
          setResult({ key: requestKey, orders: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const orders = loading ? [] : result?.orders ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  return (
    <section className="space-y-5">
      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 sm:grid-cols-[minmax(14rem,1fr)_13rem_auto]">
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Search orders<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Order ID or buyer email" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--foreground)]" /></label>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Order status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option>{["pending", "processing", "completed", "cancelled", "refunded"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <button type="submit" className="pm-button pm-button-primary self-end">Search</button>
      </form>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading orders" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && orders.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No orders match these filters.</p> : null}
      {!loading && orders.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Order ID</th><th className="px-4 py-4">Buyer</th><th className="px-4 py-4">Date</th><th className="px-4 py-4">Total</th><th className="px-4 py-4">Payment</th><th className="px-4 py-4">Order status</th><th className="px-4 py-4"><span className="sr-only">Details</span></th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{orders.map((order) => <tr key={order.id}>
              <td className="px-4 py-4 font-semibold">{order.orderId}</td>
              <td className="px-4 py-4"><span className="block">{order.buyerName}</span><span className="text-xs text-[var(--ink-soft)]">{order.buyerEmail}</span></td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminDate(order.date)}</td>
              <td className="whitespace-nowrap px-4 py-4 font-semibold">{formatAdminMoney(order.total, order.currency)}</td>
              <td className="px-4 py-4 capitalize">{order.paymentStatus}</td>
              <td className="px-4 py-4 capitalize">{order.orderStatus}</td>
              <td className="px-4 py-4"><button type="button" onClick={() => setSelected(order)} className="font-semibold text-[var(--primary)] hover:underline">Details</button></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Order pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <OrderDetails order={selected} onClose={() => setSelected(null)} /> : null}
    </section>
  );
}
