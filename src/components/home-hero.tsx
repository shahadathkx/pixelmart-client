import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { SearchBar } from "@/components/search-bar";

const assetTypes = [
  { label: "Templates", mark: "T", tone: "bg-[#dce6ff] text-[var(--primary)]" },
  { label: "UI kits", mark: "UI", tone: "bg-[var(--accent)] text-[var(--accent-ink)]" },
  { label: "Source code", mark: "</>", tone: "bg-[var(--foreground)] text-white" },
  { label: "Graphics", mark: "✳", tone: "bg-[#ffe0d8] text-[#913f30]" },
  { label: "E-books", mark: "Aa", tone: "bg-[#e8f3d9] text-[#36511a]" },
  { label: "Slides", mark: "▥", tone: "bg-[#f5e6ff] text-[#703d91]" },
];

export function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 -top-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-[var(--accent)]/45 blur-3xl"
      />
      <div className="mx-auto grid min-h-[38rem] w-full max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.08fr_0.92fr] md:py-24">
        <Reveal className="max-w-2xl">
          <p className="section-eyebrow">Good finds. Independent minds.</p>
          <h1 className="font-[family-name:var(--font-heading)] text-5xl font-semibold leading-[0.98] tracking-[-0.065em] sm:text-6xl lg:text-7xl">
            Discover digital assets for your next{" "}
            <span className="relative inline-block">
              big idea
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0 -z-10 h-3 w-full -rotate-2 rounded-full bg-[var(--accent)] sm:h-4"
              />
            </span>
            .
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--ink-soft)] sm:text-xl">
            Find thoughtful templates, tools, and creative resources from independent makers.
          </p>
          <SearchBar className="mt-8 max-w-2xl" />
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Link href="/explore" className="pm-button pm-button-primary">
              Explore all assets <span aria-hidden="true">→</span>
            </Link>
            <Link href="/ai-assistant" className="pm-button pm-button-outline">
              Get AI recommendations <span aria-hidden="true">✦</span>
            </Link>
            <span className="text-sm font-medium text-[var(--ink-soft)]">
              Find a new favorite in a few clicks.
            </span>
          </div>
        </Reveal>

        <Reveal className="relative mx-auto w-full max-w-[31rem]" delay={0.12}>
          <div className="absolute -left-7 top-10 h-24 w-24 rounded-[2rem] bg-[var(--coral)] sm:-left-10 sm:h-32 sm:w-32" />
          <div className="absolute -bottom-7 right-2 h-24 w-24 rounded-full border-[18px] border-[var(--primary)] sm:-bottom-10 sm:h-32 sm:w-32 sm:border-[24px]" />
          <div className="relative rounded-[2rem] border border-[var(--line)] bg-white/75 p-4 shadow-[0_30px_90px_rgba(21,34,56,0.12)] backdrop-blur sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary)]">
                  The maker shelf
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-heading)] text-xl font-semibold tracking-tight sm:text-2xl">
                  Ideas, made tangible.
                </h2>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--foreground)] text-xl text-white">
                ↗
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {assetTypes.map(({ label, mark, tone }) => (
                <div
                  key={label}
                  className="flex min-h-28 flex-col justify-between rounded-[1.25rem] border border-[var(--line)] bg-[var(--background)] p-3.5 sm:min-h-32 sm:p-4"
                >
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl font-[family-name:var(--font-heading)] font-bold ${tone}`}>
                    {mark}
                  </span>
                  <span className="mt-4 text-sm font-bold">{label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-3 text-center text-sm font-semibold text-[var(--accent-ink)]">
              Find the right piece for your next big thing.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
