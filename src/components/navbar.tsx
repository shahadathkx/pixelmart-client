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
  const { data: session, isPending } = authClient.useSession();
  const [menuOpen, setMenuOpen] = useState(false);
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

        <div className="hidden items-center gap-2.5 lg:flex">
          {!isPending && session ? (
            <>
              <Link href={getDashboardPath(role)} className="pm-button pm-button-outline">
                {dashboardLabel(role)}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="pm-button pm-button-primary"
              >
                Logout
              </button>
            </>
          ) : !isPending ? (
            <>
              <Link href="/login" className="pm-link px-3 py-2 text-sm font-semibold">
                Login
              </Link>
              <Link href="/register" className="pm-button pm-button-primary">
                Register
              </Link>
            </>
          ) : (
            <span aria-label="Checking your account" className="h-10 w-24" />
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
                <>
                  <Link
                    href={getDashboardPath(role)}
                    onClick={() => setMenuOpen(false)}
                    className="pm-button pm-button-outline flex-1"
                  >
                    {dashboardLabel(role)}
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="pm-button pm-button-primary flex-1"
                  >
                    Logout
                  </button>
                </>
              ) : !isPending ? (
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
