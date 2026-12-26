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
  const { session, isPending } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      const returnTo = `${pathname}${window.location.search}`;
      router.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    if (roles && !roles.includes(session.user.role ?? "buyer")) {
      router.replace("/unauthorized");
    }
  }, [isPending, pathname, roles, router, session]);

  if (isPending || !session) return <Loading />;
  if (roles && !roles.includes(session.user.role ?? "buyer")) return <Loading />;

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
