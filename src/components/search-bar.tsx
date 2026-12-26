export function SearchBar({
  placeholder = "Search templates, UI kits, graphics...",
  className = "",
}: {
  placeholder?: string;
  className?: string;
}) {
  return (
    <form
      action="/explore"
      method="get"
      role="search"
      className={`flex w-full items-center gap-2 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-[0_12px_35px_rgba(21,34,56,0.08)] ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="ml-2 h-5 w-5 shrink-0 text-[var(--ink-soft)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="q"
        placeholder={placeholder}
        aria-label="Search digital assets"
        className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--ink-soft)]"
      />
      <button type="submit" className="pm-button pm-button-primary min-h-11 px-4 sm:px-6">
        <span className="hidden sm:inline">Search</span>
        <span className="sm:hidden" aria-hidden="true">→</span>
      </button>
    </form>
  );
}
