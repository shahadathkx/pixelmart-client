"use client";

import Link from "next/link";
import { useApiList } from "@/hooks/use-api-list";
import { normalizeProduct, type Product } from "@/lib/home-data";
import { CardGridSkeleton, HomeSectionEmpty, HomeSectionError } from "@/components/home-data-state";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";

const productKeys = ["products"];

function ProductSection({
  title,
  eyebrow,
  description,
  path,
  emptyLabel,
}: {
  title: string;
  eyebrow: string;
  description: string;
  path: string;
  emptyLabel: string;
}) {
  const { items, isLoading, error, retry } = useApiList<Product>(
    path,
    productKeys,
    normalizeProduct,
  );

  return (
    <section className="border-y border-[var(--line)] bg-white/55">
      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="mb-8 flex flex-col justify-between gap-5 md:mb-10 md:flex-row md:items-end">
          <Reveal>
            <p className="section-eyebrow">{eyebrow}</p>
            <h2 className="section-title">{title}</h2>
          </Reveal>
          <Reveal className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between md:max-w-xl md:flex-col md:items-end" delay={0.08}>
            <p className="max-w-md text-sm leading-6 text-[var(--ink-soft)]">{description}</p>
            <Link href="/explore" className="pm-link shrink-0 text-sm font-bold text-[var(--primary)] hover:underline">
              Explore all <span aria-hidden="true">→</span>
            </Link>
          </Reveal>
        </div>

        {isLoading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <HomeSectionError message={error} onRetry={retry} />
        ) : items.length === 0 ? (
          <HomeSectionEmpty label={emptyLabel} />
        ) : (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(0, 6).map((product, index) => (
              <Reveal key={product.id} delay={index * 0.045}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeaturedTrendingProducts() {
  return (
    <>
      <ProductSection
        eyebrow="Handpicked for you"
        title="Featured products"
        description="A few standout finds, chosen from the independent makers on PixelMart."
        path="/api/products/featured?limit=6"
        emptyLabel="Featured products"
      />
      <ProductSection
        eyebrow="Popular right now"
        title="Trending products"
        description="See what shoppers are exploring across the marketplace."
        path="/api/products/trending?limit=6"
        emptyLabel="Trending products"
      />
    </>
  );
}
