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

type Product = {
  id: string;
  name: string;
  seller: string;
  category: string;
  price: number;
  currency: string;
  status: string;
  rejectionReason?: string;
  description: string;
  createdAt?: string;
};

function productsFrom(data: unknown): Product[] {
  return adminRecords(data, "products").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id"));
    const name = adminText(adminFirst(record, "name", "title"));
    const price = adminNumber(adminFirst(record, "price", "amount"));
    const seller = adminText(adminFirst(record, "sellerName", "creatorName", "seller", "owner")) ?? "—";
    if (!id || !name || price === undefined) throw new Error(`The API returned an incomplete product (${index + 1}).`);
    return {
      id,
      name,
      seller,
      category: adminText(adminFirst(record, "categoryName", "category", "type")) ?? "—",
      price,
      currency: adminText(adminFirst(record, "currency", "currencyCode")) ?? "USD",
      status: adminText(adminFirst(record, "status", "approvalStatus")) ?? "unknown",
      rejectionReason: adminText(adminFirst(record, "rejectionReason", "adminNote", "reviewNote")),
      description: adminText(adminFirst(record, "description", "fullDescription")) ?? "",
      createdAt: adminText(adminFirst(record, "createdAt", "submittedAt")),
    };
  });
}

function ReasonDialog({ product, busy, onClose, onSubmit }: {
  product: Product;
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Close rejection form" />
      <form role="dialog" aria-modal="true" aria-labelledby="product-rejection-title" onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) {
          toast.error("Enter a reason for rejecting this product.");
          return;
        }
        onSubmit(reason.trim());
      }} className="relative z-10 w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
        <div><p className="section-eyebrow">Product moderation</p><h2 id="product-rejection-title" className="font-[family-name:var(--font-heading)] text-xl font-semibold">Reject {product.name}</h2></div>
        <label className="block text-sm font-semibold">Rejection reason (required)<textarea required rows={5} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] p-3" /></label>
        <div className="flex gap-2"><button type="submit" disabled={busy || !reason.trim()} className="pm-button bg-red-700 text-white hover:bg-red-800">{busy ? "Saving…" : "Reject product"}</button><button type="button" disabled={busy} onClick={onClose} className="pm-button pm-button-outline">Cancel</button></div>
      </form>
    </div>
  );
}

function ProductDetails({ product, onClose }: { product: Product; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close product details" />
      <section role="dialog" aria-modal="true" aria-labelledby="admin-product-title" className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><p className="section-eyebrow">Product listing</p><h2 id="admin-product-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{product.name}</h2></div><button type="button" onClick={onClose} aria-label="Close product details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button></div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Seller</dt><dd className="mt-1 text-sm font-medium">{product.seller}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Category</dt><dd className="mt-1 text-sm font-medium">{product.category}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Price</dt><dd className="mt-1 text-sm font-medium">{formatAdminMoney(product.price, product.currency)}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{product.status}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Submitted</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(product.createdAt ?? "")}</dd></div>
          {product.rejectionReason ? <div className="sm:col-span-2"><dt className="text-xs font-semibold text-red-700">Rejection reason</dt><dd className="mt-1 whitespace-pre-line text-sm text-red-700">{product.rejectionReason}</dd></div> : null}
          <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Description</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{product.description || "—"}</dd></div>
        </dl>
      </section>
    </div>
  );
}

export function AdminProducts() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const [rejecting, setRejecting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => adminQuery(page, { q: search, status }), [page, search, status]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; products: Product[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/products?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const products = productsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected products response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, products, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load products for moderation.";
        if (active) {
          setResult({ key: requestKey, products: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const products = loading ? [] : result?.products ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function moderate(product: Product, status: string, rejectionReason?: string) {
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...(rejectionReason ? { rejectionReason } : {}) }),
      });
      if (!response.success) throw new Error(response.message);
      toast.success(status === "approved" ? "Product approved." : status === "rejected" ? "Product rejected." : "Product archived.");
      setSelected(null);
      setRejecting(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to moderate this product.");
    } finally {
      setBusy(false);
    }
  }

  function approve(product: Product) {
    if (!window.confirm(`Approve “${product.name}”?`)) return;
    void moderate(product, "approved");
  }

  function archive(product: Product) {
    if (!window.confirm(`Archive “${product.name}”?`)) return;
    void moderate(product, "archived");
  }

  async function remove(product: Product) {
    if (!window.confirm(`Permanently delete “${product.name}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      if (!response.success) throw new Error(response.message);
      toast.success("Product deleted.");
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to delete this product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 sm:grid-cols-[minmax(14rem,1fr)_13rem_auto]">
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Search products<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Product or seller" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--foreground)]" /></label>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option>{["pending", "approved", "rejected", "archived"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <button type="submit" className="pm-button pm-button-primary self-end">Search</button>
      </form>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading products" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && products.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No products match these filters.</p> : null}
      {!loading && products.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Product</th><th className="px-4 py-4">Seller</th><th className="px-4 py-4">Category</th><th className="px-4 py-4">Price</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Rejection reason</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{products.map((product) => <tr key={product.id}>
              <td className="px-4 py-4"><span className="font-semibold">{product.name}</span><span className="mt-1 block text-xs text-[var(--ink-soft)]">{formatAdminDate(product.createdAt ?? "")}</span></td>
              <td className="px-4 py-4">{product.seller}</td>
              <td className="px-4 py-4">{product.category}</td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminMoney(product.price, product.currency)}</td>
              <td className="px-4 py-4 capitalize">{product.status}</td>
              <td className="max-w-48 px-4 py-4 text-xs text-red-700">{product.rejectionReason || "—"}</td>
              <td className="px-4 py-4"><div className="flex gap-3 whitespace-nowrap">
                <button type="button" onClick={() => setSelected(product)} className="font-semibold text-[var(--primary)] hover:underline">View</button>
                {!["approved", "archived"].includes(product.status.toLowerCase()) ? <button type="button" disabled={busy} onClick={() => approve(product)} className="font-semibold text-emerald-800 hover:underline">Approve</button> : null}
                {product.status.toLowerCase() !== "archived" ? <button type="button" disabled={busy} onClick={() => setRejecting(product)} className="font-semibold text-red-700 hover:underline">Reject</button> : null}
                {product.status.toLowerCase() !== "archived" ? <button type="button" disabled={busy} onClick={() => archive(product)} className="font-semibold hover:underline">Archive</button> : null}
                <button type="button" disabled={busy} onClick={() => void remove(product)} className="font-semibold text-red-700 hover:underline">Delete</button>
              </div></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Admin product pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <ProductDetails product={selected} onClose={() => setSelected(null)} /> : null}
      {rejecting ? <ReasonDialog product={rejecting} busy={busy} onClose={() => setRejecting(null)} onSubmit={(reason) => void moderate(rejecting, "rejected", reason)} /> : null}
    </section>
  );
}
