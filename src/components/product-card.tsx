"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { Product } from "@/lib/home-data";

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

function Stars({ rating }: { rating?: number }) {
  if (rating === undefined) {
    return <span className="text-xs text-[var(--ink-soft)]">New</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold">
      <span aria-hidden="true" className="text-amber-500">★</span>
      {rating.toFixed(1)}
      <span className="sr-only">out of 5 stars</span>
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const reduceMotion = useReducedMotion();
  const hasDiscount =
    product.discountPrice !== undefined && product.discountPrice < product.price;
  const displayPrice =
    hasDiscount && product.discountPrice !== undefined
      ? product.discountPrice
      : product.price;

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="pm-card group h-full overflow-hidden p-3.5"
    >
      <Link
        href={`/products/${encodeURIComponent(product.id)}`}
        aria-label={`View ${product.name}`}
        className="pm-link flex h-full flex-col"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[var(--surface-muted)]">
          {product.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
            <img
              src={product.thumbnail}
              alt={`${product.name} preview`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#e7edff] via-[#f2f0e8] to-[#e8f3d9] p-5 text-center">
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[var(--primary)]">
                {product.category}
              </span>
              <span aria-hidden="true" className="mt-4 font-[family-name:var(--font-heading)] text-4xl font-semibold text-[var(--foreground)]/75">
                PM
              </span>
            </div>
          )}
          <span className="absolute left-3 top-3 max-w-[80%] truncate rounded-full bg-white/90 px-3 py-1 text-[0.68rem] font-bold text-[var(--foreground)] shadow-sm backdrop-blur">
            {product.category}
          </span>
          {hasDiscount ? (
            <span className="absolute right-3 top-3 rounded-full bg-[var(--coral)] px-2.5 py-1 text-[0.68rem] font-extrabold text-[var(--foreground)]">
              SALE
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 font-[family-name:var(--font-heading)] text-lg font-semibold leading-snug tracking-tight">
              {product.name}
            </h3>
            <Stars rating={product.rating} />
          </div>
          <p className="mt-2 text-xs text-[var(--ink-soft)]">
            by <span className="font-semibold text-[var(--foreground)]">{product.seller}</span>
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-[family-name:var(--font-heading)] text-lg font-bold">
                {formatPrice(displayPrice, product.currency)}
              </span>
              {hasDiscount ? (
                <span className="text-xs text-[var(--ink-soft)] line-through">
                  {formatPrice(product.price, product.currency)}
                </span>
              ) : null}
            </div>
            <span className="text-xs font-bold text-[var(--primary)] transition-transform group-hover:translate-x-0.5">
              View Details <span aria-hidden="true">→</span>
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
