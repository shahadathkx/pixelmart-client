import Link from "next/link";

export function PaymentResultNotice({
  status,
}: {
  status: "failed" | "cancelled";
}) {
  const failed = status === "failed";
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 sm:px-8 md:py-24">
      <section className="rounded-3xl border border-[var(--line)] bg-white p-8">
        <p className="section-eyebrow">Payment status</p>
        <h1 className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
          {failed ? "Payment failed" : "Payment cancelled"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
          {failed
            ? "Your payment could not be completed. Your cart is still available if you want to try again."
            : "No payment was taken. Your cart is still available whenever you’re ready."}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/checkout" className="pm-button pm-button-primary">
            Try checkout again
          </Link>
          <Link href="/cart" className="pm-button pm-button-outline">
            View cart
          </Link>
          <Link href="/explore" className="pm-link self-center text-sm font-semibold text-[var(--primary)] hover:underline">
            Continue exploring
          </Link>
        </div>
      </section>
    </div>
  );
}
