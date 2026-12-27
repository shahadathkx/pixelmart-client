"use client";

import Link from "next/link";
import { useApiList } from "@/hooks/use-api-list";
import { normalizeCreator, type Creator } from "@/lib/home-data";
import { CardGridSkeleton, HomeSectionEmpty, HomeSectionError } from "@/components/home-data-state";
import { Reveal } from "@/components/reveal";

const creatorKeys = ["creators"];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function FeaturedCreators() {
  const { items, isLoading, error, retry } = useApiList<Creator>(
    "/api/sellers/featured?limit=6",
    creatorKeys,
    normalizeCreator,
  );

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
      <Reveal className="mb-8 flex flex-col justify-between gap-5 md:mb-10 md:flex-row md:items-end">
        <div>
          <p className="section-eyebrow">Meet the makers</p>
          <h2 className="section-title">Creators worth a closer look.</h2>
        </div>
        <p className="max-w-md text-sm leading-6 text-[var(--ink-soft)]">
          Get to know the independent minds behind the work you love.
        </p>
      </Reveal>

      {isLoading ? (
        <CardGridSkeleton count={6} variant="creator" />
      ) : error ? (
        <HomeSectionError message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <HomeSectionEmpty label="Featured creators" />
      ) : (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((creator, index) => (
            <Reveal key={creator.id} delay={index * 0.045}>
            <article className="pm-card h-full items-center p-6 text-center">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[var(--surface-muted)] shadow-sm">
                {creator.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- API image hosts are dynamic.
                  <img
                    src={creator.avatar}
                    alt={`${creator.name} profile`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-[family-name:var(--font-heading)] text-2xl font-bold text-[var(--primary)]">
                    {initials(creator.name)}
                  </span>
                )}
              </div>
              <h3 className="mt-4 font-[family-name:var(--font-heading)] text-xl font-semibold tracking-tight">
                {creator.name}
              </h3>
              <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[var(--ink-soft)]">
                {creator.bio || "Independent creator sharing original digital work."}
              </p>
              <div className="mt-auto flex items-center justify-center gap-4 pt-5 text-xs font-semibold text-[var(--ink-soft)]">
                {creator.productsCount !== undefined ? (
                  <span>{creator.productsCount} products</span>
                ) : null}
                {creator.rating !== undefined ? (
                  <span><span className="text-amber-500">★</span> {creator.rating.toFixed(1)}</span>
                ) : null}
              </div>
              <Link
                href={`/creators/${encodeURIComponent(creator.id)}`}
                className="pm-button pm-button-outline mt-5 w-full"
              >
                Visit creator
              </Link>
            </article>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
