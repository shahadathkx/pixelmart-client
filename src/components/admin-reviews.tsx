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
  type AdminPagination,
} from "@/lib/admin-data";

type Review = {
  id: string;
  product: string;
  reviewer: string;
  rating: number;
  comment: string;
  status: string;
  date: string;
};

function reviewsFrom(data: unknown): Review[] {
  return adminRecords(data, "reviews").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id"));
    const productValue = adminFirst(record, "product", "item");
    const product = isJsonRecord(productValue) ? productValue : undefined;
    const productName = adminText(adminFirst(record, "productName", "itemName")) ??
      adminText(product ? adminFirst(product, "name", "title") : undefined);
    const reviewerValue = adminFirst(record, "reviewer", "user", "customer");
    const reviewerRecord = isJsonRecord(reviewerValue) ? reviewerValue : undefined;
    const reviewer = adminText(adminFirst(record, "reviewerName", "buyerName", "customerName")) ??
      adminText(reviewerRecord ? adminFirst(reviewerRecord, "name", "email") : undefined);
    const rating = adminNumber(adminFirst(record, "rating", "stars", "score"));
    const comment = adminText(adminFirst(record, "comment", "content", "review", "body"));
    if (!id || !productName || !rating || !comment) throw new Error(`The API returned an incomplete review (${index + 1}).`);
    return {
      id,
      product: productName,
      reviewer: reviewer ?? "Customer",
      rating,
      comment,
      status: adminText(adminFirst(record, "status", "moderationStatus")) ?? "pending",
      date: adminText(adminFirst(record, "createdAt", "date")) ?? "",
    };
  });
}

function RemoveReviewDialog({ busy, onClose, onSubmit }: {
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Close removal form" />
      <form role="dialog" aria-modal="true" aria-labelledby="remove-review-title" onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) {
          toast.error("Enter a reason for removing this review.");
          return;
        }
        onSubmit(reason.trim());
      }} className="relative z-10 w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
        <div><p className="section-eyebrow">Review moderation</p><h2 id="remove-review-title" className="font-[family-name:var(--font-heading)] text-xl font-semibold">Remove review</h2></div>
        <p className="text-sm text-[var(--ink-soft)]">A reason is required and will be recorded for this moderation action.</p>
        <label className="block text-sm font-semibold">Removal reason<textarea required rows={4} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] p-3" /></label>
        <div className="flex gap-2"><button type="submit" disabled={busy || !reason.trim()} className="pm-button bg-red-700 text-white hover:bg-red-800">{busy ? "Removing…" : "Remove review"}</button><button type="button" disabled={busy} onClick={onClose} className="pm-button pm-button-outline">Cancel</button></div>
      </form>
    </div>
  );
}

function ReviewDetails({ review, onClose, onApprove, onRemove }: {
  review: Review;
  onClose: () => void;
  onApprove: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close review details" />
      <section role="dialog" aria-modal="true" aria-labelledby="admin-review-title" className="relative z-10 w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><p className="section-eyebrow">Review moderation</p><h2 id="admin-review-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{review.product}</h2></div><button type="button" onClick={onClose} aria-label="Close review details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button></div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Reviewer</dt><dd className="mt-1 text-sm font-medium">{review.reviewer}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Rating</dt><dd className="mt-1 text-sm font-medium">★ {review.rating} / 5</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{review.status}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Date</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(review.date)}</dd></div>
        </dl>
        <p className="mt-5 whitespace-pre-wrap rounded-xl bg-[var(--surface-muted)] p-4 text-sm leading-6">{review.comment}</p>
        <div className="mt-5 flex gap-2">
          {review.status.toLowerCase() !== "approved" ? <button type="button" onClick={onApprove} className="pm-button pm-button-primary">Approve</button> : null}
          <button type="button" onClick={onRemove} className="pm-button bg-red-700 text-white hover:bg-red-800">Remove</button>
        </div>
      </section>
    </div>
  );
}

export function AdminReviews() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Review | null>(null);
  const [removing, setRemoving] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => adminQuery(page, { status }), [page, status]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; reviews: Review[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/reviews?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const reviews = reviewsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected reviews response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, reviews, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load reviews.";
        if (active) {
          setResult({ key: requestKey, reviews: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const reviews = loading ? [] : result?.reviews ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function approve(review: Review) {
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/reviews/${encodeURIComponent(review.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "approved" }),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Review approved.");
      setSelected(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to approve this review.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(review: Review, reason: string) {
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/reviews/${encodeURIComponent(review.id)}`, {
        method: "DELETE",
        body: JSON.stringify({ reason }),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Review removed.");
      setSelected(null);
      setRemoving(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to remove this review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">Moderate customer feedback. Removal requires a reason.</p>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option>{["pending", "approved", "rejected"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading reviews" className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && reviews.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No reviews match this status.</p> : null}
      {!loading && reviews.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Product</th><th className="px-4 py-4">Reviewer</th><th className="px-4 py-4">Rating</th><th className="px-4 py-4">Comment</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Date</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{reviews.map((review) => <tr key={review.id}>
              <td className="px-4 py-4 font-semibold">{review.product}</td>
              <td className="px-4 py-4">{review.reviewer}</td>
              <td className="whitespace-nowrap px-4 py-4 text-amber-700">★ {review.rating}</td>
              <td className="max-w-60 px-4 py-4"><span className="line-clamp-2 text-xs text-[var(--ink-soft)]">{review.comment}</span></td>
              <td className="px-4 py-4 capitalize">{review.status}</td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminDate(review.date)}</td>
              <td className="px-4 py-4"><div className="flex gap-3 whitespace-nowrap"><button type="button" onClick={() => setSelected(review)} className="font-semibold text-[var(--primary)] hover:underline">Details</button><button type="button" disabled={busy} onClick={() => setRemoving(review)} className="font-semibold text-red-700 hover:underline">Remove</button></div></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Review pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <ReviewDetails review={selected} onClose={() => setSelected(null)} onApprove={() => void approve(selected)} onRemove={() => { setRemoving(selected); setSelected(null); }} /> : null}
      {removing ? <RemoveReviewDialog busy={busy} onClose={() => setRemoving(null)} onSubmit={(reason) => void remove(removing, reason)} /> : null}
    </section>
  );
}
