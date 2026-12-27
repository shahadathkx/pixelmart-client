import Link from "next/link";

export function HomeSectionError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[var(--line)] bg-white px-6 py-8 text-center"
    >
      <p className="font-semibold">We couldn’t load this section.</p>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">{message}</p>
      <button onClick={onRetry} type="button" className="pm-button pm-button-outline mt-4">
        Try again
      </button>
    </div>
  );
}

export function HomeSectionEmpty({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--line)] px-6 py-9 text-center">
      <p className="font-semibold">Nothing here just yet</p>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        {label} will appear here as soon as they’re available.
      </p>
      <Link href="/explore" className="pm-button pm-button-outline mt-4">
        Explore the marketplace
      </Link>
    </div>
  );
}

export function CardGridSkeleton({
  count,
  variant = "product",
}: {
  count: number;
  variant?: "product" | "creator" | "review";
}) {
  return (
    <div
      aria-label={`Loading ${variant === "product" ? "products" : variant === "creator" ? "creators" : "reviews"}`}
      role="status"
      className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={`pm-card animate-pulse overflow-hidden ${variant === "review" ? "min-h-56 p-6" : "p-4"}`}
        >
          {variant !== "review" ? (
            <div className={variant === "product" ? "aspect-[4/3] rounded-xl bg-[var(--surface-muted)]" : "mx-auto mt-3 h-24 w-24 rounded-full bg-[var(--surface-muted)]"} />
          ) : null}
          <div className={`space-y-3 ${variant === "creator" ? "mt-5" : "mt-4"}`}>
            <div className="h-4 w-2/3 rounded bg-[var(--surface-muted)]" />
            <div className="h-3 w-full rounded bg-[var(--surface-muted)]" />
            <div className="h-3 w-4/5 rounded bg-[var(--surface-muted)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
