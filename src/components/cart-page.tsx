"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthRequiredError, apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { normalizeCommerceItems, type CommerceItem } from "@/lib/commerce-data";

function formatPrice(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function CartPage() {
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
    apiFetch<unknown>("/api/cart", { auth: "required" })
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const cartItems = normalizeCommerceItems(response.data, ["items", "cartItems"]);
        if (active) setResult({ key: attempt, items: cartItems, error: null });
      })
      .catch((cause: unknown) => {
        if (cause instanceof AuthRequiredError) return;
        if (active) {
          const message = cause instanceof Error ? cause.message : "Unable to load your cart.";
          setResult({ key: attempt, items: [], error: message });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, session, sessionPending]);

  async function removeItem(productId: string) {
    const toastId = toast.loading("Removing item...");
    try {
      await apiFetch<unknown>("/api/cart", {
        auth: "required",
        method: "DELETE",
        body: JSON.stringify({ productId }),
      });
      toast.success("Removed from your cart.");
      setAttempt((current) => current + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to remove this item.");
    } finally {
      toast.dismiss(toastId);
    }
  }

  const subtotal = items.reduce((total, item) => {
    const price = item.product.discountPrice ?? item.product.price;
    return total + price * item.quantity;
  }, 0);
  const currency = items[0]?.product.currency ?? "USD";

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <p className="section-eyebrow">Ready when you are</p>
      <h1 className="section-title">Your cart</h1>

      {sessionPending || isLoading ? (
        <div role="status" aria-label="Loading cart" className="mt-8 space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          ))}
        </div>
      ) : !session ? (
        <div className="mt-8 rounded-2xl border border-[var(--line)] bg-white p-6 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Log in to see your cart</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Your cart is waiting for you when you sign in.</p>
          <Link href="/login?redirect=%2Fcart" className="pm-button pm-button-primary mt-5">Log in</Link>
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
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Your cart is empty</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Find something useful from an independent creator.</p>
          <Link href="/explore" className="pm-button pm-button-primary mt-5">Explore products</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <ul className="space-y-3">
            {items.map(({ id, product, quantity }) => (
              <li key={id} className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-white p-4 sm:flex-row sm:items-center">
                <Link
                  href={`/products/${encodeURIComponent(product.id)}`}
                  className="flex min-w-0 flex-1 items-center gap-4"
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-muted)]">
                    {product.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
                      <img src={product.thumbnail} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{product.name}</h2>
                    <p className="mt-1 text-sm text-[var(--ink-soft)]">{product.category} · Qty {quantity}</p>
                    <p className="mt-2 font-bold">{formatPrice((product.discountPrice ?? product.price) * quantity, product.currency)}</p>
                  </div>
                </Link>
                <button type="button" className="pm-button pm-button-outline shrink-0" onClick={() => removeItem(product.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5">
            <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Order summary</h2>
            <div className="mt-4 flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal, currency)}</span>
            </div>
            <Link href="/checkout" className="pm-button pm-button-primary mt-5 w-full">
              Continue to checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
