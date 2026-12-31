"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ProductCard } from "@/components/product-card";
import { AuthRequiredError, apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { normalizeCommerceItems, type CommerceItem } from "@/lib/commerce-data";

export function WishlistPage() {
  const { session, isPending: sessionPending } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: number;
    items: CommerceItem[];
    error: string | null;
  } | null>(null);
  const isLoading = sessionPending || (Boolean(session) && result?.key !== attempt);
  const items = isLoading ? [] : result?.items ?? [];
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    if (sessionPending || !session) return;
    let active = true;
    apiFetch<unknown>("/api/wishlist", { auth: "required" })
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const wishlistItems = normalizeCommerceItems(response.data, ["items", "wishlist"]);
        if (active) setResult({ key: attempt, items: wishlistItems, error: null });
      })
      .catch((cause: unknown) => {
        if (cause instanceof AuthRequiredError) return;
        if (active) {
          const message = cause instanceof Error ? cause.message : "Unable to load your wishlist.";
          setResult({ key: attempt, items: [], error: message });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, session, sessionPending]);

  async function removeItem(productId: string) {
    const loadingToast = toast.loading("Removing from wishlist...");
    try {
      await apiFetch<unknown>("/api/wishlist", {
        auth: "required",
        method: "DELETE",
        body: JSON.stringify({ productId }),
      });
      toast.success("Removed from your wishlist.");
      setAttempt((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to update your wishlist.");
    } finally {
      toast.dismiss(loadingToast);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <p className="section-eyebrow">Saved for later</p>
      <h1 className="section-title">Your wishlist</h1>

      {sessionPending || isLoading ? (
        <div role="status" aria-label="Loading wishlist" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="aspect-[4/3] animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          ))}
        </div>
      ) : !session ? (
        <div className="mt-8 rounded-2xl border border-[var(--line)] bg-white p-6 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Log in to see your wishlist</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Sign in to find your saved products.</p>
          <Link href="/login?redirect=%2Fwishlist" className="pm-button pm-button-primary mt-5">Log in</Link>
        </div>
      ) : error ? (
        <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-white p-6 text-red-700">
          <p>{error}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[var(--line)] px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Your wishlist is empty</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Save products you’d like to come back to.</p>
          <Link href="/explore" className="pm-button pm-button-primary mt-5">Explore products</Link>
        </div>
      ) : (
        <div className="mt-8 grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ id, product }) => (
            <div key={id} className="flex flex-col gap-3">
              <ProductCard product={product} />
              <button
                type="button"
                className="pm-button pm-button-outline w-full"
                onClick={() => removeItem(product.id)}
              >
                Remove from wishlist
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
