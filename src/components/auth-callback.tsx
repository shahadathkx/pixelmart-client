"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/app/loading";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardPath, getSafeRedirectPath } from "@/lib/auth-redirect";

export default function AuthCallback({
  redirectTo,
}: {
  redirectTo?: string;
}) {
  const { session, isPending } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/login");
      return;
    }

    router.replace(
      getSafeRedirectPath(redirectTo) || getDashboardPath(session.user.role),
    );
    router.refresh();
  }, [isPending, redirectTo, router, session]);

  return <Loading />;
}
