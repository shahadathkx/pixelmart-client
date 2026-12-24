import Link from "next/link";

type BrandProps = {
  light?: boolean;
};

export function Brand({ light = false }: BrandProps) {
  return (
    <Link
      href="/"
      aria-label="PixelMart home"
      className={`pm-link inline-flex items-center gap-2.5 font-semibold tracking-tight ${
        light ? "text-white" : "text-[var(--foreground)]"
      }`}
    >
      <svg
        aria-hidden="true"
        className="h-9 w-9 shrink-0"
        viewBox="0 0 36 36"
        fill="none"
      >
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#3657D6" />
        <path
          d="M11 11h6v6h-6zM19 11h6v6h-6zM11 19h6v6h-6z"
          fill="#C8EF75"
        />
        <path d="M19 19h6v6h-6z" fill="#fff" />
      </svg>
      <span className="font-[family-name:var(--font-heading)] text-[1.2rem] font-bold">
        PixelMart
      </span>
    </Link>
  );
}
