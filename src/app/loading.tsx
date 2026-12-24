export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading PixelMart"
      className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-5 py-16 sm:px-8 md:py-24"
    >
      <span className="sr-only">Loading page content…</span>
      <div className="h-4 w-36 animate-pulse rounded-full bg-[var(--surface-muted)]" />
      <div className="h-16 max-w-2xl animate-pulse rounded-2xl bg-[var(--surface-muted)] sm:h-24" />
      <div className="h-7 max-w-xl animate-pulse rounded-xl bg-[var(--surface-muted)]" />
      <div className="mt-4 flex gap-3">
        <div className="h-12 w-40 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
        <div className="h-12 w-36 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {["one", "two", "three"].map((item) => (
          <div
            key={item}
            className="h-56 animate-pulse rounded-[1.15rem] border border-[var(--line)] bg-white"
          />
        ))}
      </div>
    </div>
  );
}
