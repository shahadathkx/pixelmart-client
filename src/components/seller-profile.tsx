"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { apiFetch } from "@/lib/api";
import {
  normalizeCreator,
  normalizeProduct,
  type Creator,
  type Product,
} from "@/lib/home-data";

type Seller = Creator & {
  joinedAt?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function profileFrom(data: unknown): Seller {
  const record =
    isRecord(data) && isRecord(data.seller)
      ? data.seller
      : isRecord(data) && isRecord(data.user)
        ? data.user
        : data;
  if (!isRecord(record)) throw new Error("The API returned an invalid seller profile.");
  const profile = normalizeCreator(record, 0);
  const joinedAt = record.createdAt ?? record.joinedAt;
  return {
    ...profile,
    joinedAt: typeof joinedAt === "string" ? joinedAt : undefined,
  };
}

function productsFrom(data: unknown): Record<string, unknown>[] {
  const values = Array.isArray(data)
    ? data
    : isRecord(data)
      ? data.products ?? data.items ?? data.results
      : undefined;
  if (!Array.isArray(values) || !values.every(isRecord)) {
    throw new Error("The API returned an unexpected seller products response.");
  }
  return values.filter((product) => {
    const status = product.status ?? product.approvalStatus;
    return typeof status !== "string" || status.toLowerCase() === "approved";
  });
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function SellerProfile({ sellerId }: { sellerId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    seller: Seller | null;
    products: Product[];
    error: string | null;
  } | null>(null);
  const requestKey = `${sellerId}:${attempt}`;
  const isLoading = result?.key !== requestKey;
  const seller = isLoading ? null : result?.seller ?? null;
  const products = isLoading ? [] : result?.products ?? [];
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    const id = encodeURIComponent(sellerId);
    Promise.all([
      apiFetch<unknown>(`/api/sellers/${id}`, {}, { auth: false }),
      apiFetch<unknown>(`/api/sellers/${id}/products?status=approved`, {}, { auth: false }),
    ])
      .then(([sellerResponse, productsResponse]) => {
        if (!sellerResponse.success || !productsResponse.success) {
          throw new Error("The seller profile could not be loaded.");
        }
        const profile = profileFrom(sellerResponse.data);
        const approvedProducts = productsFrom(productsResponse.data).map((product, index) =>
          normalizeProduct(product, index),
        );
        if (active) {
          setResult({
            key: requestKey,
            seller: profile,
            products: approvedProducts,
            error: null,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            seller: null,
            products: [],
            error: cause instanceof Error ? cause.message : "Unable to load this seller.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, requestKey, sellerId]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8">
        <div role="status" aria-label="Loading seller profile" className="animate-pulse">
          <div className="h-8 w-64 rounded bg-[var(--surface-muted)]" />
          <div className="mt-4 h-4 w-96 max-w-full rounded bg-[var(--surface-muted)]" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="pm-card aspect-[4/3] animate-pulse bg-[var(--surface-muted)]" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8">
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-red-700">
          <p>{error ?? "This seller could not be found."}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <Link href="/explore" className="pm-link text-sm font-semibold text-[var(--primary)] hover:underline">
        ← Explore products
      </Link>
      <header className="mt-6 flex flex-col gap-5 rounded-3xl border border-[var(--line)] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--surface-muted)]">
          {seller.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
            <img src={seller.avatar} alt={`${seller.name} profile`} className="h-full w-full object-cover" />
          ) : (
            <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-[var(--primary)]">{initials(seller.name)}</span>
          )}
        </div>
        <div>
          <p className="section-eyebrow">Independent creator</p>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight">{seller.name}</h1>
          {seller.bio ? <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ink-soft)]">{seller.bio}</p> : null}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-[var(--ink-soft)]">
            <span>{seller.productsCount ?? products.length} approved products</span>
            {seller.rating !== undefined ? <span><span className="text-amber-500">★</span> {seller.rating.toFixed(1)} rating</span> : null}
            {seller.joinedAt ? <span>Member since {new Date(seller.joinedAt).toLocaleDateString()}</span> : null}
          </div>
        </div>
      </header>

      <section className="mt-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="section-eyebrow">Available on PixelMart</p>
            <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Approved products</h2>
          </div>
          <span className="text-sm text-[var(--ink-soft)]">{products.length} products</span>
        </div>
        {products.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--line)] px-6 py-10 text-center text-sm text-[var(--ink-soft)]">
            This seller has no approved products yet.
          </p>
        ) : (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </section>
    </div>
  );
}
