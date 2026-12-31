"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  getComparedProductIds,
  removeComparedProduct,
} from "@/lib/compare-storage";
import { isJsonRecord } from "@/lib/commerce-data";
import { normalizeProduct, type Product } from "@/lib/home-data";

const maximumCompareItems = 3;

function productRecordFrom(data: unknown): Record<string, unknown> {
  const record =
    isJsonRecord(data) && isJsonRecord(data.product)
      ? data.product
      : isJsonRecord(data) && isJsonRecord(data.item)
        ? data.item
        : data;
  if (!isJsonRecord(record)) throw new Error("The API returned an invalid product.");
  return record;
}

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

export function ComparePage() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: number;
    items: Product[];
    error: string | null;
  } | null>(null);
  const isLoading = result?.key !== attempt;
  const items = (isLoading ? [] : result?.items ?? []).slice(0, maximumCompareItems);
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      const productIds = getComparedProductIds();
      return Promise.all(
        productIds.map(async (id, index) => {
          const response = await apiFetch<unknown>(
            `/api/products/${encodeURIComponent(id)}`,
            { auth: "none" },
          );
          if (!response.success) throw new Error(response.message);
          return normalizeProduct(productRecordFrom(response.data), index);
        }),
      );
    };
    loadProducts()
      .then((products) => {
        if (active) setResult({ key: attempt, items: products, error: null });
      })
      .catch((cause: unknown) => {
        if (active) {
          const message = cause instanceof Error ? cause.message : "Unable to load comparison.";
          setResult({ key: attempt, items: [], error: message });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  function removeItem(productId: string) {
    try {
      removeComparedProduct(productId);
      setAttempt((current) => current + 1);
    } catch (cause) {
      setResult({
        key: attempt,
        items,
        error: cause instanceof Error ? cause.message : "Unable to update comparison.",
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <p className="section-eyebrow">Side by side</p>
      <h1 className="section-title">Compare products</h1>

      {isLoading ? (
        <div role="status" aria-label="Loading comparison" className="mt-8 h-64 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
      ) : error ? (
        <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-white p-6 text-red-700">
          <p>{error}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[var(--line)] px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">Nothing to compare yet</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Add up to three products using Compare on a product page.</p>
          <Link href="/explore" className="pm-button pm-button-primary mt-5">Explore products</Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)]">
                <th scope="col" className="w-40 p-4 text-[var(--ink-soft)]">Product</th>
                {items.map((product) => (
                  <th scope="col" key={product.id} className="min-w-52 p-4 align-top">
                    <Link href={`/products/${encodeURIComponent(product.id)}`} className="pm-link font-semibold hover:underline">
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      className="mt-2 block text-xs font-semibold text-red-700 hover:underline"
                      onClick={() => removeItem(product.id)}
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[var(--line)]">
                <th scope="row" className="p-4 text-[var(--ink-soft)]">Price</th>
                {items.map((product) => (
                  <td key={product.id} className="p-4 font-semibold">
                    {formatPrice(product.discountPrice ?? product.price, product.currency)}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-[var(--line)]">
                <th scope="row" className="p-4 text-[var(--ink-soft)]">Category</th>
                {items.map((product) => <td key={product.id} className="p-4">{product.category}</td>)}
              </tr>
              <tr className="border-b border-[var(--line)]">
                <th scope="row" className="p-4 text-[var(--ink-soft)]">File type</th>
                {items.map((product) => <td key={product.id} className="p-4">{product.fileType ?? "—"}</td>)}
              </tr>
              <tr className="border-b border-[var(--line)]">
                <th scope="row" className="p-4 text-[var(--ink-soft)]">Rating</th>
                {items.map((product) => (
                  <td key={product.id} className="p-4">
                    {product.rating === undefined ? "New" : `★ ${product.rating.toFixed(1)} / 5`}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="p-4 text-[var(--ink-soft)]">Seller</th>
                {items.map((product) => (
                  <td key={product.id} className="p-4">
                    {product.sellerId ? (
                      <Link href={`/sellers/${encodeURIComponent(product.sellerId)}`} className="pm-link text-[var(--primary)] hover:underline">
                        {product.seller}
                      </Link>
                    ) : product.seller}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
