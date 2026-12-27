"use client";

import { useEffect, useMemo, useState } from "react";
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

type ProductOption = { id: string; name: string };
type SellerReview = {
  id: string;
  productId: string;
  productName: string;
  buyer: string;
  rating: number;
  comment: string;
  date: string;
};

function productsFrom(data: unknown): ProductOption[] {
  return sellerRecords(data, "products").flatMap((record) => {
    const id = sellerText(firstValue(record, "id", "_id"));
    const name = sellerText(firstValue(record, "name", "title"));
    return id && name ? [{ id, name }] : [];
  });
}

function reviewsFrom(data: unknown): SellerReview[] {
  return sellerRecords(data, "reviews").map((record, index) => {
    const id = sellerText(firstValue(record, "id", "_id"));
    const product = firstValue(record, "product", "item");
    const productRecord = isJsonRecord(product) ? product : undefined;
    const productId = sellerText(firstValue(record, "productId", "product_id")) ??
      sellerText(productRecord ? firstValue(productRecord, "id", "_id") : undefined);
    const productName = sellerText(firstValue(record, "productName", "itemName")) ??
      sellerText(productRecord ? firstValue(productRecord, "name", "title") : undefined);
    const buyer = sellerText(firstValue(record, "buyerName", "reviewerName", "customerName")) ??
      sellerText(firstValue(record, "buyer", "reviewer", "user")) ??
      "Customer";
    const rating = sellerNumber(firstValue(record, "rating", "stars", "score"));
    const comment = sellerText(firstValue(record, "comment", "content", "review", "body"));
    if (!id || !productId || !productName || rating === undefined || !comment) {
      throw new Error(`The API returned an incomplete review (${index + 1}).`);
    }
    return {
      id,
      productId,
      productName,
      buyer,
      rating,
      comment,
      date: sellerText(firstValue(record, "createdAt", "date")) ?? "",
    };
  });
}

function dateLabel(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function SellerReviews() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [productError, setProductError] = useState<string | null>(null);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (productId) params.set("productId", productId);
    if (rating) params.set("rating", rating);
    return params.toString();
  }, [page, productId, rating]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{
    key: string;
    reviews: SellerReview[];
    pagination: SellerPagination;
    error?: string;
  } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/seller/products?limit=100")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const values = productsFrom(response.data);
        if (active) {
          setProducts(values);
          setProductError(null);
        }
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your products for review filtering.";
        if (active) {
          setProductError(message);
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/seller/reviews?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const reviews = reviewsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected reviews response.");
        const pagination = sellerPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, reviews, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load seller reviews.";
        if (active) {
          setResult({
            key: requestKey,
            reviews: [],
            pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
            error: message,
          });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const reviews = loading ? [] : result?.reviews ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm text-[var(--ink-soft)]">Customer feedback for your products. Reviews are view-only.</p>
        {productError ? <p role="alert" className="mt-2 text-sm text-red-700">{productError}</p> : null}
      </div>
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[var(--line)] bg-white p-4">
        <label className="min-w-52 flex-1 text-xs font-semibold text-[var(--ink-soft)]">
          Product
          <select value={productId} onChange={(event) => { setProductId(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]">
            <option value="">All products</option>
            {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        </label>
        <label className="min-w-40 flex-1 text-xs font-semibold text-[var(--ink-soft)]">
          Rating
          <select value={rating} onChange={(event) => { setRating(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]">
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>)}
          </select>
        </label>
      </div>

      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading seller reviews" className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && reviews.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No reviews match these filters.</p> : null}
      {!loading && reviews.length > 0 ? <section aria-label="Customer reviews" className="space-y-3">
        {reviews.map((review) => <article key={review.id} className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="font-semibold">{review.productName}</h2><p className="mt-1 text-sm text-[var(--ink-soft)]">By {review.buyer} · {dateLabel(review.date)}</p></div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800" aria-label={`${review.rating} out of 5 stars`}>★ {review.rating.toFixed(1)} / 5</span>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--ink-soft)]">{review.comment}</p>
        </article>)}
      </section> : null}
      {pagination && !loading && !error && pagination.totalPages > 1 ? <nav aria-label="Seller review pages" className="flex items-center justify-center gap-3">
        <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
        <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
        <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
      </nav> : null}
    </section>
  );
}
