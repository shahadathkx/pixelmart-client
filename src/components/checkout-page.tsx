"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api";
import {
  isJsonRecord,
  normalizeCommerceItems,
  numberFrom,
  type CommerceItem,
} from "@/lib/commerce-data";
import { normalizeProduct, type Product } from "@/lib/home-data";

type CheckoutSummary = {
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
};

type CheckoutState = {
  key: string;
  items: CommerceItem[];
  summary: CheckoutSummary;
  error: string | null;
};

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

function productRecordFrom(data: unknown): Record<string, unknown> {
  const value =
    isJsonRecord(data) && isJsonRecord(data.product)
      ? data.product
      : isJsonRecord(data) && isJsonRecord(data.item)
        ? data.item
        : data;
  if (!isJsonRecord(value)) throw new Error("The API returned an invalid product.");
  return value;
}

function summaryRecordFrom(data: unknown) {
  if (!isJsonRecord(data)) return undefined;
  if (isJsonRecord(data.summary)) return data.summary;
  if (isJsonRecord(data.totals)) return data.totals;
  return data;
}

function fallbackSummary(items: CommerceItem[], record?: Record<string, unknown>): CheckoutSummary {
  const subtotal =
    numberFrom(record, "subtotal", "subTotal") ??
    items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const discount =
    numberFrom(record, "applicableDiscount", "discount", "discountTotal") ??
    items.reduce((total, item) => {
      const regular = item.product.price;
      const sale = item.product.discountPrice;
      return total + (sale !== undefined && sale < regular ? regular - sale : 0) * item.quantity;
    }, 0);
  const total =
    numberFrom(record, "finalAmount", "totalAmount", "total") ??
    Math.max(0, subtotal - discount);
  return {
    subtotal,
    discount,
    total,
    currency: typeof record?.currency === "string"
      ? record.currency
      : items[0]?.product.currency ?? "USD",
  };
}

function checkoutUrlFrom(data: unknown): string {
  const candidate = isJsonRecord(data)
    ? data.stripeUrl ?? data.checkoutUrl ?? data.url
    : undefined;
  if (typeof candidate !== "string" || !candidate) {
    throw new Error("The checkout response did not include a Stripe URL.");
  }
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("The checkout response included an invalid Stripe URL.");
  }
  if (url.protocol !== "https:") {
    throw new Error("The checkout response included an insecure payment URL.");
  }
  return url.toString();
}

export function CheckoutPage({ productId }: { productId?: string }) {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const requestKey = productId ?? "cart";
  const [result, setResult] = useState<CheckoutState | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const isLoading = result?.key !== requestKey;
  const items = isLoading ? [] : result?.items ?? [];
  const summary = isLoading ? null : result?.summary ?? null;
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    const loadingToast = toast.loading("Preparing your order summary...");
    const load = async () => {
      try {
        let nextItems: CommerceItem[];
        let rawData: unknown;
        if (productId) {
          const response = await apiFetch<unknown>(
            `/api/products/${encodeURIComponent(productId)}`,
            {},
            { auth: false },
          );
          if (!response.success) throw new Error(response.message);
          rawData = response.data;
          const product: Product = normalizeProduct(productRecordFrom(rawData), 0);
          nextItems = [{ id: product.id, product, quantity: 1 }];
        } else {
          const response = await apiFetch<unknown>("/api/cart");
          if (!response.success) throw new Error(response.message);
          rawData = response.data;
          nextItems = normalizeCommerceItems(rawData, ["items", "cartItems"]);
        }

        if (nextItems.length === 0) throw new Error("Your cart is empty.");
        if (active) {
          setResult({
            key: requestKey,
            items: nextItems,
            summary: fallbackSummary(nextItems, summaryRecordFrom(rawData)),
            error: null,
          });
        }
      } catch (cause) {
        if (active) {
          const message = cause instanceof Error ? cause.message : "Unable to prepare checkout.";
          setResult({
            key: requestKey,
            items: [],
            summary: { subtotal: 0, discount: 0, total: 0, currency: "USD" },
            error: message,
          });
          toast.error(message);
        }
      } finally {
        toast.dismiss(loadingToast);
      }
    };
    void load();

    return () => {
      active = false;
      toast.dismiss(loadingToast);
    };
  }, [productId, requestKey]);

  async function pay() {
    if (isPending) {
      toast.info("Checking your account. Please try again in a moment.");
      return;
    }
    if (!user) {
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
      return;
    }
    setIsPaying(true);
    const paymentToast = toast.loading("Starting secure checkout...");
    try {
      const body = productId
        ? { productId }
        : { items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })) };
      const response = await apiFetch<unknown>("/api/checkout", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!response.success) throw new Error(response.message);
      const url = checkoutUrlFrom(response.data);
      toast.success("Redirecting to secure payment...");
      window.location.assign(url);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to start checkout.");
    } finally {
      toast.dismiss(paymentToast);
      setIsPaying(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <p className="section-eyebrow">Almost yours</p>
      <h1 className="section-title">Checkout</h1>

      {isLoading ? (
        <div role="status" aria-label="Loading checkout summary" className="mt-8 grid gap-6 md:grid-cols-[1fr_20rem]">
          <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
        </div>
      ) : error ? (
        <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-white p-6 text-red-700">
          <p>{error}</p>
          <Link href="/cart" className="pm-button pm-button-outline mt-4">Return to cart</Link>
        </div>
      ) : summary ? (
        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_20rem]">
          <section aria-label="Items in this order" className="space-y-3">
            {items.map(({ id, product, quantity }) => (
              <article key={id} className="flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-white p-4">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-muted)]">
                  {product.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
                    <img src={product.thumbnail} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">{product.name}</h2>
                  <p className="mt-1 text-sm text-[var(--ink-soft)]">Quantity: {quantity}</p>
                </div>
                <span className="font-semibold">
                  {formatPrice((product.discountPrice ?? product.price) * quantity, product.currency)}
                </span>
              </article>
            ))}
          </section>

          <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5">
            <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Order summary</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Subtotal</dt>
                <dd>{formatPrice(summary.subtotal, summary.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4 text-[var(--ink-soft)]">
                <dt>Applicable Discount</dt>
                <dd>−{formatPrice(summary.discount, summary.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-3 text-base font-bold">
                <dt>Final Amount</dt>
                <dd>{formatPrice(summary.total, summary.currency)}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="pm-button pm-button-primary mt-6 w-full"
              disabled={isPaying || summary.total < 0}
              onClick={pay}
            >
              {isPaying ? "Preparing payment..." : "Pay"}
            </button>
            <p className="mt-3 text-center text-xs text-[var(--ink-soft)]">You’ll complete payment securely with Stripe.</p>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
