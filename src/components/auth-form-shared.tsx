"use client";

type AuthCardProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-1 items-center px-5 py-14 sm:px-8">
      <div className="pm-card w-full p-6 sm:p-8">
        <p className="section-eyebrow">Welcome to PixelMart</p>
        <h1 className="font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{description}</p>
        {children}
      </div>
    </section>
  );
}

export const fieldClass =
  "mt-2 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3.5 text-sm outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15";

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
