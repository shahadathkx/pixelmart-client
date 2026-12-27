"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth-guard";
import { apiFetch } from "@/lib/api";
import {
  sellerApplicationSchema,
  type SellerApplicationInput,
} from "@/lib/seller-application";

type ApplicationField = keyof SellerApplicationInput;
type FieldErrors = Partial<Record<ApplicationField, string>>;

const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]";

function SellerApplicationForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values: SellerApplicationInput = {
      storeName: String(formData.get("storeName") ?? ""),
      storeDescription: String(formData.get("storeDescription") ?? ""),
      contactEmail: String(formData.get("contactEmail") ?? ""),
      contactPhone: String(formData.get("contactPhone") ?? ""),
      portfolioLink: String(formData.get("portfolioLink") ?? ""),
      experienceNote: String(formData.get("experienceNote") ?? ""),
    };
    const validated = sellerApplicationSchema.safeParse(values);
    if (!validated.success) {
      const fieldErrors = validated.error.flatten().fieldErrors;
      setErrors({
        storeName: fieldErrors.storeName?.[0],
        storeDescription: fieldErrors.storeDescription?.[0],
        contactEmail: fieldErrors.contactEmail?.[0],
        contactPhone: fieldErrors.contactPhone?.[0],
        portfolioLink: fieldErrors.portfolioLink?.[0],
        experienceNote: fieldErrors.experienceNote?.[0],
      });
      toast.error("Check the highlighted fields and try again.");
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const response = await apiFetch<unknown>("/api/seller-applications", {
        method: "POST",
        body: JSON.stringify(validated.data),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Your seller application was submitted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your application.");
    } finally {
      setPending(false);
    }
  }

  function errorProps(field: ApplicationField) {
    const error = errors[field];
    return {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${field}-error` : undefined,
    };
  }

  function fieldError(field: ApplicationField) {
    const error = errors[field];
    return error ? <span id={`${field}-error`} className="mt-1 block text-xs font-normal text-red-700">{error}</span> : null;
  }

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 md:py-16">
      <p className="section-eyebrow">Share your work</p>
      <h1 className="section-title">Apply to become a seller</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ink-soft)]">
        Tell us about your store and the digital products you’d like to offer.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-8 space-y-5 rounded-3xl border border-[var(--line)] bg-white p-5 sm:p-8"
      >
        <label className="block text-sm font-semibold">
          Store Name
          <input name="storeName" required autoComplete="organization" className={fieldClass} {...errorProps("storeName")} />
          {fieldError("storeName")}
        </label>

        <label className="block text-sm font-semibold">
          Store Description
          <textarea name="storeDescription" rows={4} required className={fieldClass} {...errorProps("storeDescription")} />
          {fieldError("storeDescription")}
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Contact Email
            <input name="contactEmail" type="email" required autoComplete="email" className={fieldClass} {...errorProps("contactEmail")} />
            {fieldError("contactEmail")}
          </label>
          <label className="block text-sm font-semibold">
            Contact Phone
            <input name="contactPhone" type="tel" required autoComplete="tel" className={fieldClass} {...errorProps("contactPhone")} />
            {fieldError("contactPhone")}
          </label>
        </div>

        <label className="block text-sm font-semibold">
          Portfolio Link
          <input name="portfolioLink" type="url" required placeholder="https://..." className={fieldClass} {...errorProps("portfolioLink")} />
          {fieldError("portfolioLink")}
        </label>

        <label className="block text-sm font-semibold">
          Experience Note
          <textarea name="experienceNote" rows={4} required className={fieldClass} {...errorProps("experienceNote")} />
          {fieldError("experienceNote")}
        </label>

        <button type="submit" disabled={pending} className="pm-button pm-button-primary w-full sm:w-auto">
          {pending ? "Submitting…" : "Submit application"}
        </button>
      </form>
    </div>
  );
}

export function SellerApplicationFormRoute() {
  return (
    <AuthGuard roles={["buyer"]}>
      <SellerApplicationForm />
    </AuthGuard>
  );
}
