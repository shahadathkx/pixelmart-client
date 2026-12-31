import Link from "next/link";
import { Brand } from "@/components/brand";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Products" },
  { href: "/become-a-seller", label: "Become a Seller" },
];

export function Footer() {
  const socialLinks = [
    {
      href: "https://x.com",
      label: "X",
      path: "M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.3-8.4L1.8 2h6.5l4.5 6.7L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z",
    },
    {
      href: "https://instagram.com",
      label: "Instagram",
      path: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.5-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z",
    },
    {
      href: "https://github.com",
      label: "GitHub",
      path: "M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.3.8-.6v-2.1c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.6-1.3-1.6-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.1v3.2c0 .3.2.7.8.6A11.1 11.1 0 0 0 12 .9Z",
    },
    {
      href: "https://linkedin.com",
      label: "LinkedIn",
      path: "M5.2 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM3.3 9h3.8v12H3.3V9Zm6.1 0H13v1.6h.1A4.1 4.1 0 0 1 16.8 8c4 0 4.7 2.6 4.7 6v7h-3.8v-6.2c0-1.5 0-3.4-2.1-3.4s-2.4 1.6-2.4 3.3V21H9.4V9Z",
    },
  ];

  return (
    <footer className="mt-auto bg-[var(--foreground)] text-white">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr] md:gap-8 md:py-16">
        <div className="max-w-sm">
          <Brand light />
          <p className="mt-5 max-w-xs text-sm leading-6 text-white/70">
            A thoughtful marketplace for digital goods, built to help independent
            makers share what they create.
          </p>
          <div className="mt-5 flex items-center gap-3">
            {socialLinks.map(({ href, label, path }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={`PixelMart on ${label}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white hover:text-[var(--foreground)]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d={path} />
                </svg>
              </a>
            ))}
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
      </div>

      <div className="border-t border-white/15">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-white/60 sm:px-8">
          © PixelMart. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
