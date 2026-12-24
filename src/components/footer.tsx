import Link from "next/link";
import { Brand } from "@/components/brand";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Explore Products" },
  { href: "/become-a-seller", label: "Become a Seller" },
];

export function Footer() {
  return (
    <footer className="mt-auto bg-[var(--foreground)] text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:gap-8 md:py-16">
        <div className="max-w-sm">
          <Brand light />
          <p className="mt-5 max-w-xs text-sm leading-6 text-white/70">
            A thoughtful marketplace for digital goods, built to help independent
            makers share what they create.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="PixelMart on X"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white hover:text-[var(--foreground)]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.3-8.4L1.8 2h6.5l4.5 6.7L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z" />
              </svg>
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="pm-link text-sm text-white/70 transition-colors hover:text-white"
            >
              Instagram
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-[family-name:var(--font-heading)] text-sm font-bold">
            Quick links
          </h2>
          <ul className="mt-4 space-y-3">
            {quickLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="pm-link text-sm text-white/70 transition-colors hover:text-white"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-[family-name:var(--font-heading)] text-sm font-bold">
            Get in touch
          </h2>
          <p className="mt-4 text-sm leading-6 text-white/70">
            Need a hand? Our team is happy to help.
          </p>
          <a
            href="mailto:support@pixelmart.com"
            className="pm-link mt-2 inline-block text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            support@pixelmart.com
          </a>
        </div>

        <div>
          <h2 className="font-[family-name:var(--font-heading)] text-sm font-bold">
            The fine print
          </h2>
          <ul className="mt-4 space-y-3">
            <li>
              <Link
                href="/privacy"
                className="pm-link text-sm text-white/70 transition-colors hover:text-white"
              >
                Privacy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="pm-link text-sm text-white/70 transition-colors hover:text-white"
              >
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-white/60 sm:px-8">
          © PixelMart. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
