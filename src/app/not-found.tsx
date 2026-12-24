import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-20 text-center sm:px-8">
      <p className="section-eyebrow">404 · Lost in the pixels</p>
      <h1 className="section-title mx-auto">This page isn’t here.</h1>
      <p className="mx-auto mt-5 max-w-lg leading-7 text-[var(--ink-soft)]">
        The link may be old, or the page may have moved. Let’s get you back to
        the good stuff.
      </p>
      <Link href="/" className="pm-button pm-button-primary mx-auto mt-8">
        Back to PixelMart
      </Link>
    </section>
  );
}
