import Link from "next/link";

const makerBenefits = [
  {
    number: "01",
    title: "Made for digital goods",
    description:
      "A home for the templates, tools, downloads, and creative resources people use every day.",
    tone: "bg-[var(--surface-muted)]",
  },
  {
    number: "02",
    title: "Independent by nature",
    description:
      "Find original work from makers building useful things on their own terms.",
    tone: "bg-[#e7edff]",
  },
  {
    number: "03",
    title: "Simple from start to finish",
    description:
      "Discover, purchase, and keep your digital finds together in one place.",
    tone: "bg-[#e8f3d9]",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-[var(--accent)]/45 blur-3xl"
        />
        <div className="mx-auto grid min-h-[38rem] w-full max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.08fr_0.92fr] md:py-24">
          <div className="max-w-2xl">
            <p className="section-eyebrow">Good finds. Independent minds.</p>
            <h1 className="font-[family-name:var(--font-heading)] text-5xl font-semibold leading-[0.98] tracking-[-0.065em] sm:text-6xl lg:text-7xl">
              Digital goods for your next{" "}
              <span className="relative inline-block">
                good idea
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 -z-10 h-3 w-full -rotate-2 rounded-full bg-[var(--accent)] sm:h-4"
                />
              </span>
              .
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--ink-soft)] sm:text-xl">
              Find useful, original downloads from independent makers—or bring
              your own creations to a marketplace built for digital work.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/products" className="pm-button pm-button-primary">
                Explore products
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/become-a-seller" className="pm-button pm-button-outline">
                Start selling
              </Link>
            </div>
            <p className="mt-7 text-sm font-medium text-[var(--ink-soft)]">
              Built around the people who make the internet more useful.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[31rem]">
            <div className="absolute -left-7 top-10 h-24 w-24 rounded-[2rem] bg-[var(--coral)] sm:-left-10 sm:h-32 sm:w-32" />
            <div className="absolute -bottom-7 right-2 h-24 w-24 rounded-full border-[18px] border-[var(--primary)] sm:-bottom-10 sm:h-32 sm:w-32 sm:border-[24px]" />
            <div className="relative grid aspect-[1.03] grid-cols-2 gap-3 rounded-[2rem] border border-[var(--line)] bg-white/70 p-4 shadow-[0_30px_90px_rgba(21,34,56,0.12)] backdrop-blur sm:gap-4 sm:p-6">
              <div className="flex flex-col justify-between rounded-[1.4rem] bg-[var(--foreground)] p-5 text-white sm:p-7">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--accent)]">
                  The maker shelf
                </span>
                <div>
                  <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold leading-tight tracking-[-0.05em] sm:text-4xl">
                    Ideas, made tangible.
                  </p>
                  <span className="mt-4 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/75">
                    Explore at your pace
                  </span>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-[1.4rem] bg-[#dce6ff] p-5 sm:p-7">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--primary)]">
                  Made to share
                </span>
                <div aria-hidden="true" className="relative mx-auto my-6 h-28 w-28 sm:h-36 sm:w-36">
                  <div className="absolute inset-2 rotate-12 rounded-[1.6rem] bg-[var(--primary)]" />
                  <div className="absolute inset-0 -rotate-6 rounded-[1.6rem] border-2 border-[var(--foreground)] bg-[var(--accent)]" />
                  <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--coral)] sm:h-16 sm:w-16" />
                </div>
                <p className="font-[family-name:var(--font-heading)] text-lg font-semibold leading-snug tracking-tight">
                  A little more original.
                </p>
              </div>
              <div className="col-span-2 flex min-h-24 items-center justify-between gap-4 rounded-[1.4rem] bg-[var(--accent)] px-5 py-4 sm:px-7">
                <p className="max-w-xs font-[family-name:var(--font-heading)] text-xl font-semibold leading-tight tracking-tight sm:text-2xl">
                  Your next favorite download is out there.
                </p>
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)] text-xl text-white"
                >
                  ↗
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-white/55">
        <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 md:py-24">
          <div className="mb-10 flex flex-col justify-between gap-5 md:mb-12 md:flex-row md:items-end">
            <div>
              <p className="section-eyebrow">A better kind of marketplace</p>
              <h2 className="section-title">
                Good things come from good makers.
              </h2>
            </div>
            <p className="max-w-md text-base leading-7 text-[var(--ink-soft)]">
              PixelMart brings useful digital work and the people behind it a
              little closer together.
            </p>
          </div>

          <div className="grid items-stretch gap-4 md:grid-cols-3">
            {makerBenefits.map(({ number, title, description, tone }) => (
              <article key={number} className={`pm-card ${tone} p-6 sm:p-8`}>
                <p className="text-sm font-extrabold tracking-[0.12em] text-[var(--primary)]">
                  {number}
                </p>
                <div className="mt-auto pt-12">
                  <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 md:py-24">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[1.75rem] bg-[var(--foreground)] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center md:px-14 md:py-12">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--accent)]">
              For independent makers
            </p>
            <h2 className="section-title max-w-2xl text-white">
              Make something useful? Give it a place to land.
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-white/70">
              Set up your seller profile and share your digital work with people
              looking for their next good find.
            </p>
          </div>
          <Link href="/become-a-seller" className="pm-button pm-button-accent shrink-0">
            Become a seller
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
