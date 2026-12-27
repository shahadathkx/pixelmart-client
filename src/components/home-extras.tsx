import Link from "next/link";
import { Reveal } from "@/components/reveal";

const advantages = [
  {
    number: "01",
    title: "Made by real people",
    description: "Shop directly from independent creators who care about the details.",
    tone: "bg-[var(--surface-muted)]",
  },
  {
    number: "02",
    title: "Find your kind of useful",
    description: "Explore a considered mix of digital tools, resources, and inspiration.",
    tone: "bg-[#e7edff]",
  },
  {
    number: "03",
    title: "Your files, ready when you are",
    description: "Get the digital goods you need and get back to making things happen.",
    tone: "bg-[#e8f3d9]",
  },
];

const steps = [
  {
    number: "01",
    title: "Explore",
    description: "Search the marketplace for a resource that fits your next idea.",
  },
  {
    number: "02",
    title: "Choose",
    description: "Compare details, creator notes, ratings, and what’s included.",
  },
  {
    number: "03",
    title: "Make it yours",
    description: "Get your digital download and put it to work right away.",
  },
];

export function WhyChoosePixelMart() {
  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
      <Reveal className="mb-8 flex flex-col justify-between gap-5 md:mb-10 md:flex-row md:items-end">
        <div>
          <p className="section-eyebrow">A better kind of marketplace</p>
          <h2 className="section-title">Good things come from good makers.</h2>
        </div>
        <p className="max-w-md text-sm leading-6 text-[var(--ink-soft)]">
          PixelMart brings useful digital work and the people behind it a little closer together.
        </p>
      </Reveal>
      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {advantages.map(({ number, title, description, tone }, index) => (
          <Reveal key={number} delay={index * 0.06}>
          <article className={`pm-card ${tone} p-6 sm:p-8`}>
            <p className="text-sm font-extrabold tracking-[0.12em] text-[var(--primary)]">
              {number}
            </p>
            <div className="mt-auto pt-12">
              <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{description}</p>
            </div>
          </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className="border-y border-[var(--line)] bg-white/55">
      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <Reveal className="mb-8 md:mb-10">
          <p className="section-eyebrow">Good finds, no fuss</p>
          <h2 className="section-title">Your next useful thing is three steps away.</h2>
        </Reveal>
        <div className="grid items-stretch gap-4 md:grid-cols-3">
          {steps.map(({ number, title, description }, index) => (
            <Reveal key={number} delay={index * 0.06}>
            <article className="pm-card p-6 sm:p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--primary)] font-[family-name:var(--font-heading)] text-sm font-bold text-white">
                {number}
              </span>
              <div className="mt-auto pt-10">
                <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{description}</p>
              </div>
            </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BecomeASeller() {
  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 md:py-20">
      <Reveal className="flex flex-col items-start justify-between gap-8 rounded-[1.75rem] bg-[var(--foreground)] px-6 py-10 text-white sm:px-10 md:flex-row md:items-center md:px-14 md:py-12">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--accent)]">
            For independent makers
          </p>
          <h2 className="section-title max-w-2xl text-white">
            Make something useful? Give it a place to land.
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-white/70">
            Set up your seller profile and share your digital work with people looking for their next good find.
          </p>
        </div>
        <Link href="/become-a-seller" className="pm-button pm-button-accent shrink-0">
          Become a seller <span aria-hidden="true">→</span>
        </Link>
      </Reveal>
    </section>
  );
}
