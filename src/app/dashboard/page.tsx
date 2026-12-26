"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/app/loading";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardPath } from "@/lib/auth-redirect";

export default function DashboardPage() {
  const { session, isPending } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && session) {
      router.replace(getDashboardPath(session.user.role));
    }
  }, [isPending, router, session]);

  return <Loading />;
}
