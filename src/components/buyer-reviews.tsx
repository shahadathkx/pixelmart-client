"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";

type Review = {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt?: string;
};

type PurchasedProduct = {
  id: string;
  name: string;
};

function firstValue(record: Record<string, unknown>, ...keys: string[]) {
  return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null);
}

function text(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (isJsonRecord(value)) return text(firstValue(value, "id", "_id", "name", "title"));
  return undefined;
}

function reviewList(data: unknown): Review[] {
  const rows = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? firstValue(data, "reviews", "items", "results")
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The API returned an unexpected reviews response.");
  }
  return rows.map((row, index) => {
    const product = firstValue(row, "product", "item");
    const productRecord = isJsonRecord(product) ? product : undefined;
    const productId = text(firstValue(row, "productId", "product_id")) ??
      text(productRecord ? firstValue(productRecord, "id", "_id", "productId") : undefined);
    const id = text(firstValue(row, "id", "_id"));
    const productName = text(firstValue(row, "productName", "itemName")) ??
      text(productRecord ? firstValue(productRecord, "name", "title") : undefined);
    const ratingValue = Number(firstValue(row, "rating", "stars", "score"));
    const comment = text(firstValue(row, "comment", "content", "review", "body"));
    if (!id || !productId || !productName || !Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5 || !comment) {
      throw new Error(`The API returned an incomplete review (${index + 1}).`);
    }
    return {
      id,
      productId,
      productName,
      rating: ratingValue,
      comment,
      createdAt: text(firstValue(row, "createdAt", "date")),
    };
  });
}

function purchasedProductList(data: unknown): PurchasedProduct[] {
  const rows = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? firstValue(data, "purchases", "items", "results", "orders")
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The API returned an unexpected purchases response.");
  }
  const products = rows.flatMap((purchase) => {
    const values = firstValue(purchase, "products", "items", "orderItems");
    if (values === undefined || values === null) return [];
    if (!Array.isArray(values) || !values.every(isJsonRecord)) {
      throw new Error("The API returned an invalid purchased product list.");
    }
    return values.flatMap((entry) => {
      const nested = firstValue(entry, "product", "item");
      const product = isJsonRecord(nested) ? nested : entry;
      const id = text(firstValue(product, "id", "_id", "productId")) ??
        text(firstValue(entry, "productId", "id", "_id"));
      const name = text(firstValue(product, "name", "title", "productName")) ??
        text(firstValue(entry, "productName", "name", "title"));
      return id && name ? [{ id, name }] : [];
    });
  });
  return Array.from(new Map(products.map((product) => [product.id, product])).values());
}

function dateLabel(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function BuyerReviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewRetry, setReviewRetry] = useState(0);
  const [products, setProducts] = useState<PurchasedProduct[] | null>(null);
  const [productError, setProductError] = useState<string | null>(null);
  const [productRetry, setProductRetry] = useState(0);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState("5");
  const [editComment, setEditComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/buyer/reviews")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const values = reviewList(response.data);
        if (active) {
          setReviews(values);
          setReviewError(null);
        }
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your reviews.";
        if (active) {
          setReviewError(message);
          toast.error(message);
        }
      });
    return () => {
      active = false;
    };
  }, [reviewRetry]);

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/buyer/purchases?page=1&limit=100")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const values = purchasedProductList(response.data);
        if (active) {
          setProducts(values);
          setProductError(null);
          setSelectedProductId((current) => current || values[0]?.id || "");
        }
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load your purchased products.";
        if (active) {
          setProductError(message);
          toast.error(message);
        }
      });
    return () => {
      active = false;
    };
  }, [productRetry]);

  const reviewedProductIds = useMemo(
    () => new Set((reviews ?? []).map((review) => review.productId)),
    [reviews],
  );
  const reviewableProducts = (products ?? []).filter((product) => !reviewedProductIds.has(product.id));

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedComment = comment.trim();
    const numericRating = Number(rating);
    if (!selectedProductId || !trimmedComment || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      toast.error("Choose a purchased product, a rating, and a review comment.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch<unknown>(
        `/api/products/${encodeURIComponent(selectedProductId)}/reviews`,
        { method: "POST", body: JSON.stringify({ rating: numericRating, comment: trimmedComment }) },
      );
      if (!response.success) throw new Error(response.message);
      toast.success("Your review was added.");
      setComment("");
      setRating("5");
      setReviewRetry((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to add your review.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(review: Review) {
    setEditingId(review.id);
    setEditRating(String(review.rating));
    setEditComment(review.comment);
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>, review: Review) {
    event.preventDefault();
    const trimmedComment = editComment.trim();
    const numericRating = Number(editRating);
    if (!trimmedComment || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      toast.error("Choose a rating and enter a review comment.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch<unknown>(
        `/api/reviews/${encodeURIComponent(review.id)}`,
        { method: "PATCH", body: JSON.stringify({ rating: numericRating, comment: trimmedComment }) },
      );
      if (!response.success) throw new Error(response.message);
      toast.success("Your review was updated.");
      setEditingId(null);
      setReviewRetry((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to update your review.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm(`Delete your review for ${review.productName}?`)) return;
    setSubmitting(true);
    try {
      const response = await apiFetch<unknown>(`/api/reviews/${encodeURIComponent(review.id)}`, { method: "DELETE" });
      if (!response.success) throw new Error(response.message);
      toast.success("Your review was deleted.");
      setReviewRetry((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to delete your review.");
    } finally {
      setSubmitting(false);
    }
  }

  const loading = (reviews === null && !reviewError) || (products === null && !productError);

  return (
    <div className="space-y-8">
      <p className="text-sm text-[var(--ink-soft)]">Reviews you have written for products in your purchase history.</p>
      {reviewError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-4 text-sm text-red-700">
          {reviewError} <button type="button" className="ml-2 font-semibold underline" onClick={() => setReviewRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : null}
      {productError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-4 text-sm text-red-700">
          {productError} <button type="button" className="ml-2 font-semibold underline" onClick={() => setProductRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-label="Loading reviews" className="space-y-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
        </div>
      ) : null}

      {!loading && reviewableProducts.length > 0 ? (
        <form onSubmit={submitReview} className="space-y-4 rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <div>
            <p className="section-eyebrow">Share your experience</p>
            <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Write a review</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <label className="text-sm font-semibold">
              Purchased product
              <select value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm">
                {reviewableProducts.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Rating
              <select value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm">
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Your review
            <textarea required rows={4} value={comment} onChange={(event) => setComment(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-white p-3 text-sm" />
          </label>
          <button type="submit" disabled={submitting} className="pm-button pm-button-primary">{submitting ? "Saving…" : "Submit review"}</button>
        </form>
      ) : null}

      {!loading && !reviewError && !productError && reviews?.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white p-8 text-center text-sm text-[var(--ink-soft)]">
          {reviewableProducts.length ? "You haven’t written any reviews yet." : "No purchased products are available to review."}
        </p>
      ) : null}

      {!loading && reviews && reviews.length > 0 ? (
        <section aria-label="Your reviews" className="space-y-4">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
              {editingId === review.id ? (
                <form onSubmit={(event) => saveEdit(event, review)} className="space-y-4">
                  <h2 className="font-semibold">{review.productName}</h2>
                  <div className="flex flex-wrap gap-3">
                    <label className="text-sm font-semibold">Rating
                      <select value={editRating} onChange={(event) => setEditRating(event.target.value)} className="ml-2 min-h-10 rounded-lg border border-[var(--line)] bg-white px-2">
                        {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                      </select>
                    </label>
                  </div>
                  <textarea required rows={4} value={editComment} onChange={(event) => setEditComment(event.target.value)} className="w-full rounded-xl border border-[var(--line)] bg-white p-3 text-sm" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={submitting} className="pm-button pm-button-primary">{submitting ? "Saving…" : "Save changes"}</button>
                    <button type="button" disabled={submitting} onClick={() => setEditingId(null)} className="pm-button pm-button-outline">Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">{review.productName}</h2>
                      <p className="mt-1 text-sm text-amber-600">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} <span className="text-[var(--ink-soft)]">{review.rating}/5</span></p>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <button type="button" onClick={() => startEditing(review)} className="font-semibold text-[var(--primary)] hover:underline">Edit</button>
                      <button type="button" disabled={submitting} onClick={() => deleteReview(review)} className="font-semibold text-red-700 hover:underline disabled:opacity-50">Delete</button>
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--ink-soft)]">{review.comment}</p>
                  {review.createdAt ? <p className="mt-3 text-xs text-[var(--ink-soft)]">{dateLabel(review.createdAt)}</p> : null}
                </>
              )}
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
