"use client";

import Link from "next/link";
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

type SellerProduct = {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  price: number;
  currency: string;
  status: string;
  rejectionReason?: string;
  updatedAt?: string;
  thumbnail?: string;
};

function productsFrom(data: unknown): SellerProduct[] {
  return sellerRecords(data, "products").map((record, index) => {
    const id = sellerText(firstValue(record, "id", "_id"));
    const name = sellerText(firstValue(record, "name", "title"));
    const price = sellerNumber(firstValue(record, "price", "amount"));
    if (!id || !name || price === undefined) throw new Error(`The API returned an incomplete product (${index + 1}).`);
    const category = firstValue(record, "category", "categoryName");
    const image = firstValue(record, "thumbnail", "thumbnailUrl", "image");
    return {
      id,
      name,
      category: sellerText(category) ?? "Digital asset",
      shortDescription: sellerText(firstValue(record, "shortDescription", "summary")) ?? "",
      description: sellerText(firstValue(record, "description", "fullDescription")) ?? "",
      price,
      currency: sellerText(firstValue(record, "currency", "currencyCode")) ?? "USD",
      status: sellerText(firstValue(record, "status", "approvalStatus")) ?? "Unknown",
      rejectionReason: sellerText(firstValue(record, "rejectionReason", "rejectedReason", "adminNote", "reviewNote")),
      updatedAt: sellerText(firstValue(record, "updatedAt", "updated_at")),
      thumbnail: typeof image === "string" ? image : undefined,
    };
  });
}

function amount(product: SellerProduct) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: product.currency }).format(product.price);
}

function statusStyle(status: string) {
  const value = status.toLowerCase();
  if (value === "approved" || value === "active") return "bg-emerald-50 text-emerald-800";
  if (value === "pending") return "bg-amber-50 text-amber-800";
  if (value === "rejected") return "bg-red-50 text-red-800";
  return "bg-[var(--surface-muted)] text-[var(--ink-soft)]";
}

function ProductDialog({
  product,
  mode,
  onClose,
  onSave,
}: {
  product: SellerProduct;
  mode: "view" | "edit";
  onClose: () => void;
  onSave: (values: { name: string; shortDescription: string; description: string; price: number }) => Promise<void>;
}) {
  const [name, setName] = useState(product.name);
  const [shortDescription, setShortDescription] = useState(product.shortDescription);
  const [description, setDescription] = useState(product.description);
  const [price, setPrice] = useState(String(product.price));
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Enter a product name and valid price.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        price: numericPrice,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close product details" />
      <section role="dialog" aria-modal="true" aria-labelledby="seller-product-dialog-title" className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-eyebrow">{mode === "edit" ? "Update listing" : "Product details"}</p>
            <h2 id="seller-product-dialog-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{mode === "edit" ? "Edit product" : product.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close product details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button>
        </div>
        {mode === "view" ? (
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs text-[var(--ink-soft)]">Category</dt><dd className="mt-1 text-sm font-medium">{product.category}</dd></div>
            <div><dt className="text-xs text-[var(--ink-soft)]">Price</dt><dd className="mt-1 text-sm font-medium">{amount(product)}</dd></div>
            <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{product.status}</dd></div>
            {product.updatedAt ? <div><dt className="text-xs text-[var(--ink-soft)]">Last updated</dt><dd className="mt-1 text-sm font-medium">{new Date(product.updatedAt).toLocaleDateString()}</dd></div> : null}
            {product.rejectionReason ? <div className="sm:col-span-2"><dt className="text-xs font-semibold text-red-700">Rejection reason</dt><dd className="mt-1 whitespace-pre-line text-sm text-red-700">{product.rejectionReason}</dd></div> : null}
            <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Short description</dt><dd className="mt-1 text-sm">{product.shortDescription || "—"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Full description</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{product.description || "—"}</dd></div>
          </dl>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold">Product name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3" /></label>
            <label className="block text-sm font-semibold">Short description<input value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3" /></label>
            <label className="block text-sm font-semibold">Full description<textarea rows={5} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] p-3" /></label>
            <label className="block text-sm font-semibold">Price<input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3" /></label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="pm-button pm-button-primary">{saving ? "Saving…" : "Save changes"}</button>
              <button type="button" disabled={saving} onClick={onClose} className="pm-button pm-button-outline">Cancel</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export function SellerProducts() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<{ product: SellerProduct; mode: "view" | "edit" } | null>(null);
  const requestKey = `${page}:${retry}`;
  const [result, setResult] = useState<{
    key: string;
    products: SellerProduct[];
    pagination: SellerPagination;
    error?: string;
  } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/seller/products?page=${page}&limit=10`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const products = productsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected product response.");
        const pagination = sellerPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, products, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your products.";
        if (active) {
          setResult({
            key: requestKey,
            products: [],
            pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
            error: message,
          });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, requestKey]);

  const products = loading ? [] : result?.products ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function saveProduct(product: SellerProduct, values: { name: string; shortDescription: string; description: string; price: number }) {
    try {
      const response = await apiFetch<unknown>(`/api/seller/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Product updated.");
      setSelected(null);
      setRetry((current) => current + 1);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unable to update this product.";
      toast.error(message);
    }
  }

  async function archiveProduct(product: SellerProduct) {
    if (!window.confirm(`Archive “${product.name}”?`)) return;
    try {
      const response = await apiFetch<unknown>(`/api/seller/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "archived" }),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Product archived.");
      setRetry((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to archive this product.");
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">Manage your listings, review decisions, and product details.</p>
        <Link href="/dashboard/seller/products/add" className="pm-button pm-button-primary">Add product</Link>
      </div>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading products" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && products.length === 0 ? <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center"><h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">No products yet</h2><p className="mt-2 text-sm text-[var(--ink-soft)]">Add your first product to start building your shop.</p></div> : null}
      {!loading && products.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Product</th><th className="px-4 py-4">Category</th><th className="px-4 py-4">Price</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Rejection reason</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">
              {products.map((product) => <tr key={product.id}>
                <td className="px-4 py-4"><span className="block font-semibold">{product.name}</span>{product.updatedAt ? <span className="mt-1 block text-xs text-[var(--ink-soft)]">Updated {new Date(product.updatedAt).toLocaleDateString()}</span> : null}</td>
                <td className="px-4 py-4">{product.category}</td>
                <td className="whitespace-nowrap px-4 py-4">{amount(product)}</td>
                <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(product.status)}`}>{product.status}</span></td>
                <td className="max-w-56 px-4 py-4 text-xs text-red-700">{product.rejectionReason || "—"}</td>
                <td className="px-4 py-4"><div className="flex items-center gap-3 whitespace-nowrap">
                  <button type="button" onClick={() => setSelected({ product, mode: "view" })} className="font-semibold text-[var(--primary)] hover:underline">View</button>
                  <button type="button" onClick={() => setSelected({ product, mode: "edit" })} className="font-semibold text-[var(--primary)] hover:underline">Update</button>
                  {product.status.toLowerCase() !== "archived" ? <button type="button" onClick={() => void archiveProduct(product)} className="font-semibold text-red-700 hover:underline">Archive</button> : null}
                </div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Seller product pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <ProductDialog product={selected.product} mode={selected.mode} onClose={() => setSelected(null)} onSave={(values) => saveProduct(selected.product, values)} /> : null}
    </section>
  );
}
