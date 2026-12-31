"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { normalizeReview, type CustomerReview } from "@/lib/home-data";

type Pagination = {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPagination(value: unknown, page: number): Pagination {
  if (!isRecord(value)) {
    return { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false };
  }
  const currentPage = Number(value.currentPage ?? value.page ?? page);
  const totalPages = Number(value.totalPages ?? value.pages ?? 1);
  return {
    page: Number.isInteger(currentPage) && currentPage > 0 ? currentPage : page,
    totalPages: Number.isInteger(totalPages) && totalPages > 0 ? totalPages : 1,
    hasNextPage:
      typeof value.hasNextPage === "boolean"
        ? value.hasNextPage
        : currentPage < totalPages,
    hasPreviousPage:
      typeof value.hasPreviousPage === "boolean"
        ? value.hasPreviousPage
        : currentPage > 1,
  };
}

export function ProductReviews({ productId }: { productId: string }) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    reviews: CustomerReview[];
    pagination: Pagination;
    error: string | null;
  } | null>(null);
  const requestKey = `${productId}:${page}:${attempt}`;
  const isLoading = result?.key !== requestKey;
  const reviews = isLoading ? [] : result?.reviews ?? [];
  const pagination = isLoading ? null : result?.pagination ?? null;
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(
      `/api/products/${encodeURIComponent(productId)}/reviews?page=${page}&limit=5`,
      { auth: "none" },
    )
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const payload = response.data;
        const values = Array.isArray(payload)
          ? payload
          : isRecord(payload)
            ? payload.reviews ?? payload.items ?? payload.results
            : undefined;
        if (!Array.isArray(values) || !values.every(isRecord)) {
          throw new Error("The API returned an unexpected reviews response.");
        }
        if (active) {
          setResult({
            key: requestKey,
            reviews: values.map((review, index) => normalizeReview(review, index)),
            pagination: readPagination(
              isRecord(payload) ? payload.pagination : undefined,
              page,
            ),
            error: null,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            reviews: [],
            pagination: {
              page,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
            error: cause instanceof Error ? cause.message : "Unable to load reviews.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, page, productId, requestKey]);

  return (
    <section className="mt-14 border-t border-[var(--line)] pt-8" aria-labelledby="product-reviews-heading">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow">From the community</p>
          <h2 id="product-reviews-heading" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">
            Customer reviews
          </h2>
        </div>
        {!isLoading && !error ? (
          <span className="text-sm text-[var(--ink-soft)]">{reviews.length} on this page</span>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div role="status" aria-label="Loading reviews" className="mt-5 grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="animate-pulse rounded-2xl border border-[var(--line)] bg-white p-5">
              <div className="h-4 w-1/3 rounded bg-[var(--surface-muted)]" />
              <div className="mt-4 h-3 w-full rounded bg-[var(--surface-muted)]" />
              <div className="mt-2 h-3 w-4/5 rounded bg-[var(--surface-muted)]" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[var(--line)] px-5 py-8 text-center text-sm text-[var(--ink-soft)]">
          No reviews yet. Be the first to share your experience.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-[var(--line)] bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{review.reviewer}</h3>
                <span className="text-sm font-bold"><span className="text-amber-500">★</span> {review.rating.toFixed(1)}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{review.comment}</p>
            </article>
          ))}
        </div>
      )}

      {!isLoading && !error && pagination && pagination.totalPages > 1 ? (
        <nav aria-label="Review pages" className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            className="pm-button pm-button-outline"
            disabled={!pagination.hasPreviousPage}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="pm-button pm-button-outline"
            disabled={!pagination.hasNextPage}
            onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
          >
            Next
          </button>
        </nav>
      ) : null}
    </section>
  );
}
