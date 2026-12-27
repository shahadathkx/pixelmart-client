"use client";

import { useApiList } from "@/hooks/use-api-list";
import { normalizeReview, type CustomerReview } from "@/lib/home-data";
import { CardGridSkeleton, HomeSectionEmpty, HomeSectionError } from "@/components/home-data-state";
import { Reveal } from "@/components/reveal";

const reviewKeys = ["reviews"];

function ReviewStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5 text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} aria-hidden="true" className={index < Math.round(rating) ? "" : "text-[var(--line)]"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function CustomerReviews() {
  const { items, isLoading, error, retry } = useApiList<CustomerReview>(
    "/api/reviews/latest?limit=8",
    reviewKeys,
    normalizeReview,
  );

  return (
    <section className="border-y border-[var(--line)] bg-white/55">
      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <Reveal className="mb-8 md:mb-10">
          <p className="section-eyebrow">Good words from good people</p>
          <h2 className="section-title">Made with care. Loved in real life.</h2>
        </Reveal>

        {isLoading ? (
          <CardGridSkeleton count={4} variant="review" />
        ) : error ? (
          <HomeSectionError message={error} onRetry={retry} />
        ) : items.length === 0 ? (
          <HomeSectionEmpty label="Customer reviews" />
        ) : (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {items.slice(0, 8).map((review, index) => (
              <Reveal key={review.id} delay={index * 0.04}>
              <article className="pm-card h-full p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <ReviewStars rating={review.rating} />
                  <span className="text-xs font-semibold text-[var(--ink-soft)]">
                    {review.rating.toFixed(1)} / 5
                  </span>
                </div>
                <blockquote className="mt-5 flex-1 text-sm leading-6 text-[var(--foreground)]">
                  “{review.comment}”
                </blockquote>
                <div className="mt-6 border-t border-[var(--line)] pt-4">
                  <p className="text-sm font-bold">{review.reviewer}</p>
                  <p className="mt-1 text-xs leading-5 text-[var(--ink-soft)]">
                    Purchased <span className="font-semibold text-[var(--foreground)]">{review.product}</span>
                  </p>
                </div>
              </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
