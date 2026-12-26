"use client";

import { authClient } from "@/lib/auth-client";

export function useAuth() {
  const { data: session, isPending, error, refetch } = authClient.useSession();

  return {
    session,
    user: session?.user ?? null,
    role: session?.user.role,
    isPending,
    error,
    refetch,
  };
}
