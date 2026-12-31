"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import {
  CatalogPaginationControls,
  type CatalogPagination,
} from "@/components/catalog-pagination";
import { apiFetch } from "@/lib/api";
import { normalizeProduct, type Product } from "@/lib/home-data";

type Filters = {
  q: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  rating: string;
  fileType: string;
  sort: string;
  page: string;
};

type Category = {
  value: string;
  label: string;
};

const initialFilters: Filters = {
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  rating: "",
  fileType: "",
  sort: "newest",
  page: "1",
};

function filtersFromParams(params: { get(name: string): string | null }): Filters {
  return {
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
    rating: params.get("rating") ?? "",
    fileType: params.get("fileType") ?? "",
    sort: params.get("sort") ?? initialFilters.sort,
    page: params.get("page") ?? initialFilters.page,
  };
}

function paramsFromFilters(filters: Filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function categoriesFrom(data: unknown): Category[] {
  const values = Array.isArray(data)
    ? data
    : isRecord(data)
      ? data.categories ?? data.items ?? data.results
      : undefined;
  if (!Array.isArray(values)) {
    throw new Error("The API returned an unexpected categories response.");
  }

  return values.flatMap((entry) => {
    if (typeof entry === "string" && entry.trim()) {
      return [{ value: entry, label: entry }];
    }
    if (!isRecord(entry)) return [];
    const value = entry.id ?? entry._id ?? entry.slug ?? entry.name ?? entry.title;
    const label = entry.name ?? entry.title ?? entry.label ?? value;
    return typeof value === "string" && typeof label === "string"
      ? [{ value, label }]
      : [];
  });
}

function paginationFrom(value: unknown, currentPage: number): CatalogPagination {
  if (!isRecord(value)) {
    return {
      page: currentPage,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    };
  }
  const page = Number(value.currentPage ?? value.page ?? currentPage);
  const totalPages = Number(value.totalPages ?? value.pages ?? 1);
  const totalItemsValue = Number(value.totalItems ?? value.total ?? value.count);
  return {
    page: Number.isInteger(page) && page > 0 ? page : currentPage,
    totalPages: Number.isInteger(totalPages) && totalPages > 0 ? totalPages : 1,
    totalItems: Number.isFinite(totalItemsValue) ? totalItemsValue : undefined,
    hasNextPage:
      typeof value.hasNextPage === "boolean"
        ? value.hasNextPage
        : page < totalPages,
    hasPreviousPage:
      typeof value.hasPreviousPage === "boolean"
        ? value.hasPreviousPage
        : page > 1,
  };
}

function getRequestError(cause: unknown, fallback: string) {
  if (cause instanceof TypeError && /fetch|network/i.test(cause.message)) {
    return "Marketplace data is unavailable right now. Please try again later.";
  }
  return cause instanceof Error ? cause.message : fallback;
}

export function ExploreCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const filters = useMemo(
    () => filtersFromParams(new URLSearchParams(search)),
    [search],
  );
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [categoryResult, setCategoryResult] = useState<{
    attempt: number;
    categories: Category[];
    error: string | null;
  } | null>(null);
  const categoryLoading = categoryResult?.attempt !== categoryAttempt;
  const categories = categoryLoading ? [] : categoryResult?.categories ?? [];
  const categoryError = categoryLoading ? null : categoryResult?.error ?? null;
  const [retry, setRetry] = useState(0);
  const query = useMemo(() => paramsFromFilters(filters).toString(), [filters]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{
    key: string;
    products: Product[];
    pagination: CatalogPagination;
    error: string | null;
  } | null>(null);
  const isLoading = result?.key !== requestKey;
  const products = isLoading ? [] : result?.products ?? [];
  const pagination = isLoading
    ? null
    : result?.pagination ?? {
        page: Number(filters.page) || 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      };
  const error = isLoading ? null : result?.error ?? null;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/categories", { auth: "none" })
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        if (active) {
          setCategoryResult({
            attempt: categoryAttempt,
            categories: categoriesFrom(response.data),
            error: null,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setCategoryResult({
            attempt: categoryAttempt,
            categories: [],
            error: getRequestError(cause, "Unable to load categories."),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [categoryAttempt]);

  useEffect(() => {
    let active = true;
    const requestParams = new URLSearchParams(query);
    requestParams.set("limit", "12");
    apiFetch<unknown>(`/api/products?${requestParams.toString()}`, { auth: "none" })
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const payload = response.data;
        const records = Array.isArray(payload)
          ? payload
          : isRecord(payload)
            ? payload.products ?? payload.items ?? payload.results
            : undefined;
        if (!Array.isArray(records) || !records.every(isRecord)) {
          throw new Error("The API returned an unexpected products response.");
        }
        if (active) {
          setResult({
            key: requestKey,
            products: records.map((record, index) => normalizeProduct(record, index)),
            pagination: paginationFrom(
              isRecord(payload) ? payload.pagination : undefined,
              Number(filters.page) || 1,
            ),
            error: null,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setResult({
            key: requestKey,
            products: [],
            pagination: {
              page: Number(filters.page) || 1,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
            error: getRequestError(cause, "Unable to load products."),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [filters.page, query, requestKey]);

  const updateFilter = useCallback((key: keyof Filters, value: string) => {
    const next = {
      ...filters,
      [key]: value,
      ...(key === "page" ? {} : { page: "1" }),
    };
    const params = paramsFromFilters(next);
    router.replace(`/explore?${params.toString()}`, { scroll: false });
  }, [filters, router]);

  const clearFilters = useCallback(() => {
    router.replace("/explore", { scroll: false });
  }, [router]);

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <header className="mb-9">
        <p className="section-eyebrow">PixelMart marketplace</p>
        <h1 className="section-title">Explore digital products</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ink-soft)]">
          Discover useful, original work from independent creators.
        </p>
      </header>

      <section aria-label="Product filters" className="mb-8 rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-[var(--ink-soft)]">
            Search
            <input
              type="search"
              value={filters.q}
              onChange={(event) => updateFilter("q", event.target.value)}
              placeholder="Search products..."
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--ink-soft)]">
            Category
            <select
              value={filters.category}
              onChange={(event) => updateFilter("category", event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"
            >
              <option value="">All categories</option>
              {categoryLoading ? <option disabled>Loading categories…</option> : null}
              {categories.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
            {categoryError ? (
              <span role="alert" className="mt-1 block font-normal text-red-700">
                {categoryError}
                <button type="button" className="ml-2 font-semibold underline" onClick={() => setCategoryAttempt((count) => count + 1)}>
                  Try again
                </button>
              </span>
            ) : null}
          </label>
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="text-xs font-semibold text-[var(--ink-soft)]">Price range</legend>
            <input
              type="number"
              min="0"
              step="0.01"
              aria-label="Minimum price"
              placeholder="Min"
              value={filters.minPrice}
              onChange={(event) => updateFilter("minPrice", event.target.value)}
              className="mt-1.5 min-h-11 min-w-0 rounded-xl border border-[var(--line)] px-3 text-sm"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              aria-label="Maximum price"
              placeholder="Max"
              value={filters.maxPrice}
              onChange={(event) => updateFilter("maxPrice", event.target.value)}
              className="mt-1.5 min-h-11 min-w-0 rounded-xl border border-[var(--line)] px-3 text-sm"
            />
          </fieldset>
          <label className="text-xs font-semibold text-[var(--ink-soft)]">
            Minimum rating
            <select
              value={filters.rating}
              onChange={(event) => updateFilter("rating", event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"
            >
              <option value="">Any rating</option>
              {[4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>{rating}+ stars</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-[var(--ink-soft)]">
            File type
            <input
              type="text"
              value={filters.fileType}
              onChange={(event) => updateFilter("fileType", event.target.value)}
              placeholder="e.g. PSD, PDF"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--ink-soft)] sm:col-span-2">
            Sort by
            <select
              value={filters.sort}
              onChange={(event) => updateFilter("sort", event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="best_selling">Best selling</option>
            </select>
          </label>
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">
          Products
        </h2>
        {!isLoading && !error ? (
          <p className="text-sm text-[var(--ink-soft)]">
            {pagination?.totalItems ?? products.length} found
          </p>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" className="pm-button pm-button-outline mt-4" onClick={() => setRetry((count) => count + 1)}>
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div role="status" aria-label="Loading products" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }, (_, index) => (
            <div key={index} className="pm-card animate-pulse p-4">
              <div className="aspect-[4/3] rounded-xl bg-[var(--surface-muted)]" />
              <div className="mt-4 h-4 w-2/3 rounded bg-[var(--surface-muted)]" />
              <div className="mt-3 h-3 w-full rounded bg-[var(--surface-muted)]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line)] px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">No products match your filters</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">Try changing your search or clearing one of the filters.</p>
          <button type="button" className="pm-button pm-button-outline mt-5" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
      {!isLoading && !error && pagination && products.length > 0 ? (
        <CatalogPaginationControls
          pagination={pagination}
          onPageChange={(page) => updateFilter("page", String(page))}
        />
      ) : null}
    </div>
  );
}
