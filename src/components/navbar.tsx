"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { getDashboardPath } from "@/lib/auth-redirect";
import { Brand } from "@/components/brand";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Products" },
  { href: "/ai-assistant", label: "AI Assistant" },
  { href: "/cart", label: "Cart" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/compare", label: "Compare" },
  { href: "/become-a-seller", label: "Become a Seller" },
];

function dashboardLabel(role: string | undefined) {
  if (role === "admin") return "Admin Dashboard";
  if (role === "seller") return "Seller Dashboard";
  return "Buyer Dashboard";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, error } = authClient.useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    function handleAuthRequired(event: Event) {
      const { status, returnTo } = (
        event as CustomEvent<{ status: number; returnTo: string }>
      ).detail;
      router.push(
        status === 401
          ? `/login?redirect=${encodeURIComponent(returnTo)}`
          : "/unauthorized",
      );
    }

    window.addEventListener("pixelmart:auth-required", handleAuthRequired);
    return () =>
      window.removeEventListener("pixelmart:auth-required", handleAuthRequired);
  }, [router]);

  async function handleSignOut() {
    setSignOutError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(result.error.message || "Unable to sign out. Try again.");
        return;
      }

      setMenuOpen(false);
      setAccountMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out. Try again.",
      );
    }
  }

  const role = session?.user.role;

  return (
    <header className="relative z-20 border-b border-[var(--line)] bg-[var(--background)]">
      <div className="mx-auto flex min-h-[4.75rem] w-full max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        <Brand />

        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {publicLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="pm-link text-sm font-semibold text-[var(--ink-soft)] transition-colors hover:text-[var(--foreground)]"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {!isPending && error ? (
            <span role="alert" className="max-w-56 text-xs text-red-700 sm:max-w-sm">
              Session error: {error.message || "Unable to load your session."}
            </span>
          ) : !isPending && session ? (
            <div className="relative">
              <button
                type="button"
                aria-label="Open account menu"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex h-10 items-center gap-2 rounded-full border border-[var(--line)] bg-white p-1 pr-3 text-left"
              >
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Profile image is user supplied.
                  <img src={session.user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white">
                    {session.user.name.trim().charAt(0).toUpperCase() || "U"}
                  </span>
                )}
                <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">
                  {session.user.name}
                </span>
              </button>
              {accountMenuOpen ? (
                <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-xl">
                  <p className="truncate px-3 py-2 text-xs text-[var(--ink-soft)]">{session.user.email}</p>
                  <Link
                    role="menuitem"
                    href={getDashboardPath(role)}
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setMenuOpen(false);
                    }}
                    className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    {dashboardLabel(role)}
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleSignOut}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--surface-muted)]"
                  >
                    Logout
                  </button>
                </div>
              ) : null}
            </div>
          ) : !isPending && !error ? (
            <div className="hidden items-center gap-2.5 lg:flex">
              <Link href="/login" className="pm-link px-3 py-2 text-sm font-semibold">
                Login
              </Link>
              <Link href="/register" className="pm-button pm-button-primary">
                Register
              </Link>
            </div>
          ) : (
            <span aria-label="Checking your account" className="hidden h-10 w-24 lg:block" />
          )}
        </div>

        <button
          type="button"
          className="pm-menu-toggle inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line)] bg-white lg:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
            {menuOpen ? (
              <path
                d="m6 6 12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
              />
            ) : (
              <path
                d="M4 7h16M4 12h16M4 17h16"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
              />
            )}
          </svg>
        </button>
      </div>

      {signOutError ? (
        <p role="alert" className="mx-auto max-w-7xl px-5 pb-3 text-sm text-red-700 sm:px-8">
          {signOutError}
        </p>
      ) : null}

      {menuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full border-b border-[var(--line)] bg-[var(--background)] px-5 pb-5 pt-2 shadow-lg lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {publicLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className="pm-link rounded-lg px-3 py-3 text-sm font-semibold hover:bg-[var(--surface-muted)]"
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-[var(--line)] pt-4">
              {!isPending && session ? (
                <p className="px-3 py-3 text-sm text-[var(--ink-soft)]">
                  Signed in as <span className="font-semibold text-[var(--foreground)]">{session.user.name}</span>. Use the account menu for your dashboard and sign-out.
                </p>
              ) : !isPending && !error ? (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="pm-button pm-button-outline flex-1"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="pm-button pm-button-primary flex-1"
                  >
                    Register
                  </Link>
                </>
              ) : null}
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
