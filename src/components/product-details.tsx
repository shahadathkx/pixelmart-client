"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ProductReviews } from "@/components/product-reviews";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { normalizeCommerceItems } from "@/lib/commerce-data";
import { normalizeProduct, type Product } from "@/lib/home-data";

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

function displayDate(value: string | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function ProductActions({ product }: { product: Product }) {
  const router = useRouter();
  const { user, role, isPending } = useAuth();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  if (role === "seller" && user?.id === product.sellerId) return null;

  async function perform(action: "buy" | "cart" | "wishlist" | "compare") {
    if (isPending) {
      toast.info("Checking your account. Please try again in a moment.");
      return;
    }
    if (!user) {
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
      return;
    }
    if (action === "buy") {
      router.push(`/checkout?productId=${encodeURIComponent(product.id)}`);
      return;
    }

    const endpoints = {
      cart: "/api/cart",
      wishlist: "/api/wishlist",
      compare: "/api/compare",
    } as const;
    const labels = {
      cart: "Added to cart.",
      wishlist: "Added to wishlist.",
      compare: "Added to compare list.",
    } as const;
    setBusyAction(action);
    const actionToast = toast.loading("Updating your account...");
    try {
      if (action === "compare") {
        const current = await apiFetch<unknown>("/api/compare?limit=3");
        if (!current.success) throw new Error(current.message);
        const compared = normalizeCommerceItems(current.data, ["items", "products", "compareItems"]);
        if (
          compared.length >= 3 &&
          !compared.some((item) => item.product.id === product.id)
        ) {
          throw new Error("You can compare up to 3 products at a time.");
        }
      }
      await apiFetch<unknown>(
        endpoints[action],
        {
          method: "POST",
          body: JSON.stringify({ productId: product.id }),
        },
      );
      toast.success(labels[action]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to complete this action.");
    } finally {
      toast.dismiss(actionToast);
      setBusyAction(null);
    }
  }

  return (
    <div className="mt-7">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="pm-button pm-button-primary" onClick={() => perform("buy")}>
          Buy Now
        </button>
        <button
          type="button"
          className="pm-button pm-button-outline"
          disabled={busyAction !== null}
          onClick={() => perform("cart")}
        >
          {busyAction === "cart" ? "Adding..." : "Add to Cart"}
        </button>
        <button
          type="button"
          className="pm-button pm-button-outline"
          disabled={busyAction !== null}
          onClick={() => perform("wishlist")}
        >
          {busyAction === "wishlist" ? "Saving..." : "Wishlist"}
        </button>
        <button
          type="button"
          className="pm-button pm-button-outline"
          disabled={busyAction !== null}
          onClick={() => perform("compare")}
        >
          {busyAction === "compare" ? "Adding..." : "Compare"}
        </button>
      </div>
    </div>
  );
}

export function ProductDetails({
  productRecord,
}: {
  productRecord: Record<string, unknown>;
}) {
  const product = useMemo(() => normalizeProduct(productRecord, 0), [productRecord]);
  const [activeImage, setActiveImage] = useState(product.thumbnail ?? product.images?.[0] ?? "");
  const images = Array.from(new Set([product.thumbnail, ...(product.images ?? [])].filter(
    (image): image is string => Boolean(image),
  )));
  const hasDiscount =
    product.discountPrice !== undefined && product.discountPrice < product.price;
  const price = hasDiscount ? product.discountPrice as number : product.price;
  const lastUpdated = displayDate(product.updatedAt);

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 md:py-14">
      <div className="grid gap-9 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <section aria-label="Product images">
          <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface-muted)]">
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
              <img src={activeImage} alt={`${product.name} preview`} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-[family-name:var(--font-heading)] text-6xl font-bold text-[var(--primary)]">
                PM
              </div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  aria-label={`Show product preview ${index + 1}`}
                  aria-pressed={activeImage === image}
                  onClick={() => setActiveImage(image)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 ${activeImage === image ? "border-[var(--primary)]" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic. */}
                  <img src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section>
          <Link href="/explore" className="pm-link text-sm font-semibold text-[var(--primary)] hover:underline">
            ← Explore products
          </Link>
          <p className="section-eyebrow mt-6">{product.category}</p>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight sm:text-4xl">
            {product.name}
          </h1>
          {product.shortDescription ? (
            <p className="mt-3 text-base leading-7 text-[var(--ink-soft)]">{product.shortDescription}</p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {product.rating !== undefined ? (
              <span className="font-semibold"><span className="text-amber-500">★</span> {product.rating.toFixed(1)} / 5</span>
            ) : <span className="text-[var(--ink-soft)]">New product</span>}
            {product.reviewCount !== undefined ? <span className="text-[var(--ink-soft)]">{product.reviewCount} reviews</span> : null}
            {product.sellerId ? (
              <Link href={`/sellers/${encodeURIComponent(product.sellerId)}`} className="pm-link font-semibold text-[var(--primary)] hover:underline">
                by {product.seller}
              </Link>
            ) : <span className="text-[var(--ink-soft)]">by {product.seller}</span>}
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-[family-name:var(--font-heading)] text-3xl font-bold">{formatPrice(price, product.currency)}</span>
            {hasDiscount ? (
              <span className="text-base text-[var(--ink-soft)] line-through">{formatPrice(product.price, product.currency)}</span>
            ) : null}
          </div>
          <ProductActions product={product} />

          <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-[var(--line)] py-5 text-sm">
            {product.fileType ? <div><dt className="text-[var(--ink-soft)]">File type</dt><dd className="mt-1 font-semibold">{product.fileType}</dd></div> : null}
            {product.fileSize ? <div><dt className="text-[var(--ink-soft)]">File size</dt><dd className="mt-1 font-semibold">{product.fileSize}</dd></div> : null}
            {lastUpdated ? <div><dt className="text-[var(--ink-soft)]">Last updated</dt><dd className="mt-1 font-semibold">{lastUpdated}</dd></div> : null}
            {product.salesCount !== undefined ? <div><dt className="text-[var(--ink-soft)]">Sales</dt><dd className="mt-1 font-semibold">{product.salesCount}</dd></div> : null}
          </dl>

          {product.tags.length > 0 ? (
            <div className="mt-5">
              <h2 className="text-sm font-bold">Tags</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <li key={tag} className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium">{tag}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      {product.description ? (
        <section className="mt-14 max-w-4xl border-t border-[var(--line)] pt-8">
          <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">About this product</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[var(--ink-soft)]">{product.description}</p>
        </section>
      ) : null}

      <ProductReviews productId={product.id} />
    </div>
  );
}
