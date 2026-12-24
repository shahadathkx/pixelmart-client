"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("PixelMart route error:", error);
  }, [error]);

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-20 text-center sm:px-8">
      <p className="section-eyebrow">A little detour</p>
      <h1 className="section-title mx-auto">That didn’t go as planned.</h1>
      <p className="mx-auto mt-5 max-w-lg leading-7 text-[var(--ink-soft)]">
        Something went wrong while loading this page. You can try again, or head
        back to PixelMart.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={retry} className="pm-button pm-button-primary">
          Try again
        </button>
        <Link href="/" className="pm-button pm-button-outline">
          Back to home
        </Link>
      </div>
    </section>
  );
}
