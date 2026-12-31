"use client";

import { authClient } from "@/lib/auth-client";

export default function DebugSessionPage() {
  const { data, isPending, error } = authClient.useSession();
  const cookieNames =
    typeof document === "undefined"
      ? []
      : document.cookie
          .split(";")
          .map((cookie) => cookie.trim().split("=")[0])
          .filter(Boolean);
  const safeData = data
    ? {
        ...data,
        session: { ...data.session, token: "[redacted]" },
      }
    : null;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12 sm:px-8">
      <h1 className="section-title">Session diagnostics</h1>
      <pre className="mt-6 overflow-auto rounded-2xl border border-[var(--line)] bg-white p-5 text-xs">
        {JSON.stringify({
          data: safeData,
          isPending,
          error: error
            ? { message: error.message, status: error.status, statusText: error.statusText }
            : null,
          cookieNames,
        }, null, 2)}
      </pre>
    </main>
  );
}
