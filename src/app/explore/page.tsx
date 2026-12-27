import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreCatalog } from "@/components/explore-catalog";

export const metadata: Metadata = {
  title: "Explore digital products",
  description: "Find digital products from independent creators on PixelMart.",
};

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl flex-1 animate-pulse px-5 py-12 sm:px-8">
          <div className="h-10 w-72 rounded bg-[var(--surface-muted)]" />
          <div className="mt-8 h-32 rounded-2xl bg-[var(--surface-muted)]" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="aspect-[4/3] rounded-2xl bg-[var(--surface-muted)]" />)}
          </div>
        </div>
      }
    >
      <ExploreCatalog />
    </Suspense>
  );
}
