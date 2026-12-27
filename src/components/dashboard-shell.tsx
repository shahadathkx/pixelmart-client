"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

type DashboardRole = "buyer" | "seller" | "admin";

type DashboardLink = {
  href: string;
  label: string;
  exact?: boolean;
};

function dashboardLinks(role: DashboardRole, userId: string): DashboardLink[] {
  const overview = { href: `/dashboard/${role}`, label: "Overview", exact: true };
  if (role === "buyer") {
    return [
      overview,
      { href: "/dashboard/buyer/purchases", label: "Purchases" },
      { href: "/dashboard/buyer/reviews", label: "Reviews" },
      { href: "/dashboard/buyer/profile", label: "Profile" },
    ];
  }
  if (role === "seller") {
    return [
      overview,
      { href: "/dashboard/seller/products", label: "Products", exact: true },
      { href: "/dashboard/seller/products/add", label: "Add product", exact: true },
      { href: "/dashboard/seller/sales", label: "Sales" },
      { href: "/dashboard/seller/earnings", label: "Earnings" },
      { href: "/dashboard/seller/reviews", label: "Reviews" },
      { href: "/dashboard/seller/profile", label: "Profile" },
      ...(userId ? [{ href: `/sellers/${encodeURIComponent(userId)}`, label: "Public profile" }] : []),
    ];
  }
  return [
    overview,
    { href: "/dashboard/admin/users", label: "Users" },
    { href: "/dashboard/admin/sellers", label: "Sellers" },
    { href: "/dashboard/admin/products", label: "Products" },
    { href: "/dashboard/admin/orders", label: "Orders" },
    { href: "/dashboard/admin/payments", label: "Payments" },
    { href: "/dashboard/admin/reviews", label: "Reviews" },
    { href: "/dashboard/admin/categories", label: "Categories" },
  ];
}

function pageTitle(pathname: string, role: DashboardRole) {
  const segments = pathname.split("/").filter(Boolean);
  const segment = segments[segments.length - 1];
  if (!segment || segment === role) return `${role[0].toUpperCase()}${role.slice(1)} overview`;
  return segment[0].toUpperCase() + segment.slice(1);
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const pathRole = pathname.split("/")[2];
  const role: DashboardRole =
    pathRole === "seller" || pathRole === "admin" || pathRole === "buyer"
      ? pathRole
      : user?.role === "seller" || user?.role === "admin"
        ? user.role
        : "buyer";
  const links = useMemo(() => dashboardLinks(role, user?.id ?? ""), [role, user?.id]);
  const title = pageTitle(pathname, role);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  async function signOut() {
    try {
      const result = await authClient.signOut();
      if (result.error) {
        toast.error(result.error.message || "Unable to sign out.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign out.");
    }
  }

  function renderSidebar(isCollapsed: boolean, mobile = false) {
    return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-16 items-center justify-between border-b border-white/10 px-4">
        <Link href={`/dashboard/${role}`} className="truncate font-[family-name:var(--font-heading)] text-lg font-bold text-white">
          {isCollapsed ? "PM" : "PixelMart"}
        </Link>
        {mobile ? (
          <button type="button" className="h-10 w-10 rounded-lg text-white" aria-label="Close dashboard navigation" onClick={() => setMobileOpen(false)}>
            ×
          </button>
        ) : (
          <button
            type="button"
            className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 lg:inline-flex"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((value) => !value)}
          >
            <span aria-hidden="true">{isCollapsed ? "→" : "←"}</span>
          </button>
        )}
      </div>
      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 px-3 py-5">
        {links.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              aria-label={isCollapsed ? link.label : undefined}
              title={isCollapsed ? link.label : undefined}
              onClick={() => {
                if (mobile) setMobileOpen(false);
              }}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                active ? "bg-white text-[var(--foreground)]" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-bold">
                {link.label.slice(0, 1)}
              </span>
              {isCollapsed ? null : <span className="truncate">{link.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white">
          <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10">↗</span>
          {isCollapsed ? null : <span>Back to marketplace</span>}
        </Link>
      </div>
    </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[var(--background)]">
      <aside
        className={`hidden shrink-0 flex-col bg-[var(--foreground)] text-white transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[5.25rem]" : "w-64"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between border-b border-[var(--line)] bg-[var(--background)]/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open dashboard navigation"
              aria-expanded={mobileOpen}
              className="pm-menu-toggle inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-white lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <span aria-hidden="true">☰</span>
            </button>
            <h1 className="truncate font-[family-name:var(--font-heading)] text-lg font-semibold sm:text-xl">
              {title}
            </h1>
          </div>

          <div className="relative ml-3">
            <button
              type="button"
              className="flex max-w-[15rem] items-center gap-2 rounded-xl p-1.5 text-left hover:bg-[var(--surface-muted)]"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              onClick={() => setProfileOpen((value) => !value)}
            >
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- Profile image is user supplied.
                <img src={user.image} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
                  {initials(user?.name ?? "User")}
                </span>
              )}
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate text-sm font-semibold">{user?.name ?? "Account"}</span>
                <span className="block truncate text-xs text-[var(--ink-soft)]">{user?.email}</span>
              </span>
              <span aria-hidden="true" className="text-xs">⌄</span>
            </button>
            {profileOpen ? (
              <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-xl">
                {role === "buyer" ? (
                  <Link role="menuitem" href="/dashboard/buyer/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Profile settings
                  </Link>
                ) : null}
                <button role="menuitem" type="button" onClick={signOut} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50">
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <div className="flex-1 px-4 py-6 sm:px-7 sm:py-8">{children}</div>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/45"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileOpen(false)}
          />
          <aside role="dialog" aria-modal="true" aria-label="Dashboard navigation" className="relative h-full w-[min(19rem,85vw)] bg-[var(--foreground)] text-white shadow-2xl">
            {renderSidebar(false, true)}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
