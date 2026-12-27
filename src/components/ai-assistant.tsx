"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ProductCard } from "@/components/product-card";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import { normalizeProduct, type Product } from "@/lib/home-data";

type Recommendation = {
  product: Product;
  reason?: string;
};

const promptExamples = [
  "A dark dashboard UI kit for a SaaS app",
  "Minimal resume templates for a product designer",
  "Warm, handmade-style illustrations for a coffee shop",
];

function displayText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  return undefined;
}

function recommendationsFrom(data: unknown): Recommendation[] {
  const rows = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? data.recommendations ?? data.products ?? data.results ?? data.items
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The recommendation service returned an unexpected response.");
  }

  const separateReasons = isJsonRecord(data) && Array.isArray(data.reasons) ? data.reasons : [];
  return rows.map((item, index) => {
    const productData = isJsonRecord(item.product)
      ? item.product
      : isJsonRecord(item.item)
        ? item.item
        : item;
    const reason =
      displayText(item.reason) ??
      displayText(item.aiReason) ??
      displayText(item.explanation) ??
      displayText(item.rationale) ??
      displayText(separateReasons[index]);
    return {
      product: normalizeProduct(productData, index),
      reason,
    };
  });
}

export function AiAssistant() {
  const formRef = useRef<HTMLFormElement>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const request = prompt.trim();
    if (!request) {
      toast.error("Describe what you’re looking for first.");
      return;
    }

    setLoading(true);
    setError(null);
    setRecommendations(null);
    try {
      const response = await apiFetch<unknown>(
        "/api/ai/recommend",
        { method: "POST", body: JSON.stringify({ prompt: request }) },
        { auth: false },
      );
      if (!response.success) throw new Error(response.message);
      setRecommendations(recommendationsFrom(response.data));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong while finding recommendations.";
      setError(message);
      toast.error("We couldn’t find recommendations right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <header className="mx-auto max-w-3xl text-center">
        <p className="section-eyebrow">PixelMart AI assistant</p>
        <h1 className="section-title">Tell us what you’re looking for</h1>
        <p className="mt-4 text-sm leading-6 text-[var(--ink-soft)] sm:text-base">
          Describe a project, style, or goal. We’ll find digital products that fit.
        </p>
      </header>

      <form ref={formRef} onSubmit={submit} className="mx-auto mt-8 max-w-3xl rounded-3xl border border-[var(--line)] bg-white p-3 shadow-[0_16px_50px_rgba(21,34,56,0.08)] sm:p-4">
        <label htmlFor="ai-product-prompt" className="sr-only">Describe the product you need</label>
        <textarea
          id="ai-product-prompt"
          rows={3}
          maxLength={1000}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="For example: a dark dashboard UI kit for a SaaS app"
          className="w-full resize-y rounded-2xl border-0 bg-[var(--background)] p-4 text-sm leading-6 outline-none ring-[var(--primary)] focus:ring-2"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-3">
          <span className="text-xs text-[var(--ink-soft)]">{prompt.length}/1000</span>
          <button type="submit" disabled={loading || !prompt.trim()} className="pm-button pm-button-primary min-w-36">
            {loading ? "Finding matches…" : "Get recommendations"}
          </button>
        </div>
      </form>

      <section aria-label="Example prompts" className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-2">
        <span className="mr-1 text-xs font-semibold text-[var(--ink-soft)]">Try:</span>
        {promptExamples.map((example) => (
          <button
            key={example}
            type="button"
            disabled={loading}
            onClick={() => setPrompt(example)}
            className="rounded-full border border-[var(--line)] bg-white px-3 py-2 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </section>

      <section aria-live="polite" aria-busy={loading} className="mx-auto mt-12 max-w-6xl">
        {loading ? (
          <div role="status" aria-label="Finding product recommendations" className="space-y-5">
            <div className="flex items-center justify-center gap-3 text-sm font-medium text-[var(--primary)]">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--primary)]" />
              Thinking about your request and finding a good fit…
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => <div key={item} className="animate-pulse rounded-2xl border border-[var(--line)] bg-white p-3">
                <div className="aspect-[4/3] rounded-xl bg-[var(--surface-muted)]" />
                <div className="mt-4 h-4 w-2/3 rounded bg-[var(--surface-muted)]" />
                <div className="mt-3 h-3 w-full rounded bg-[var(--surface-muted)]" />
                <div className="mt-2 h-3 w-4/5 rounded bg-[var(--surface-muted)]" />
              </div>)}
            </div>
          </div>
        ) : error ? (
          <div role="alert" className="mx-auto max-w-2xl rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center">
            <span aria-hidden="true" className="text-3xl">✦</span>
            <h2 className="mt-2 font-[family-name:var(--font-heading)] text-xl font-semibold">We hit a small snag</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">Your prompt is safe. Please try again in a moment.</p>
            <p className="mt-2 break-words text-xs text-[var(--ink-soft)]">{error}</p>
            <button type="button" onClick={() => formRef.current?.requestSubmit()} className="pm-button pm-button-outline mt-4">
              Try again
            </button>
          </div>
        ) : recommendations === null ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center">
            <span aria-hidden="true" className="text-4xl">✦</span>
            <h2 className="mt-3 font-[family-name:var(--font-heading)] text-xl font-semibold">Your next great find starts with an idea</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">Add a few details above, or choose an example prompt to get started.</p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center">
            <span aria-hidden="true" className="text-4xl">⌕</span>
            <h2 className="mt-3 font-[family-name:var(--font-heading)] text-xl font-semibold">No matches just yet</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">Try adding a style, file type, or intended use to your prompt.</p>
          </div>
        ) : (
          <>
            <div className="mb-5 text-center">
              <p className="section-eyebrow">Picked for your prompt</p>
              <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Recommended products</h2>
            </div>
            <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map(({ product, reason }) => (
                <article key={product.id} className="flex flex-col gap-3">
                  <ProductCard product={product} />
                  <div className="flex-1 rounded-2xl border border-[var(--line)] bg-white px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">Why it matches</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--ink-soft)]">{reason ?? "The assistant didn’t include an explanation for this match."}</p>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
