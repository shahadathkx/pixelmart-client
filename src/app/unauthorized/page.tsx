import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Access unavailable",
};

export default function UnauthorizedPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-20 text-center sm:px-8">
      <p className="section-eyebrow">403 · Not this time</p>
      <h1 className="section-title mx-auto">You don’t have access to this page.</h1>
      <p className="mx-auto mt-5 max-w-lg leading-7 text-[var(--ink-soft)]">
        If you think you should be able to view this, contact support or return
        to the marketplace.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="pm-button pm-button-primary">
          Back to PixelMart
        </Link>
        <Link href="/login" className="pm-button pm-button-outline">
          Switch account
        </Link>
      </div>
    </section>
  );
}
