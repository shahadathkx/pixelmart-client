"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import Loading from "@/app/loading";
import { useAuth } from "@/hooks/use-auth";

type AuthGuardProps = {
  children: ReactNode;
  roles?: string[];
};

export function AuthGuard({ children, roles }: AuthGuardProps) {
  const { session, isPending, error } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isPending || error) return;

    if (!session) {
      const returnTo = `${pathname}${window.location.search}`;
      router.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    if (roles && !roles.includes(session.user.role ?? "")) {
      router.replace("/unauthorized");
    }
  }, [error, isPending, pathname, roles, router, session]);

  if (isPending) return <Loading />;
  if (error) {
    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900"
        >
          <h1 className="text-lg font-semibold">Unable to verify your session</h1>
          <p className="mt-2 text-sm">{error.message || "Unable to load your session."}</p>
        </section>
      </main>
    );
  }
  if (!session) return <Loading />;
  if (roles && !roles.includes(session.user.role ?? "")) return <Loading />;

  return children;
}

export function RoleGuard({
  children,
  roles,
}: {
  children: ReactNode;
  roles: string[];
}) {
  return <AuthGuard roles={roles}>{children}</AuthGuard>;
}
