"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/app/loading";
import { authClient } from "@/lib/auth-client";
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

    const resolveDestination = async () => {
      let role: string | undefined = session.user.role;
      if (!role) {
        const refreshedSession = await authClient.getSession({
          fetchOptions: { cache: "no-store" },
        });
        role = refreshedSession.data?.user.role;
      }
      router.replace(getSafeRedirectPath(redirectTo) || getDashboardPath(role));
      router.refresh();
    };
    void resolveDestination();
  }, [isPending, redirectTo, router, session]);

  return <Loading />;
}
