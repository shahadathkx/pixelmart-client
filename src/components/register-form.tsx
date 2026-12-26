"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AuthCard, errorMessage, fieldClass } from "@/components/auth-form-shared";
import { authClient } from "@/lib/auth-client";
import { getDashboardPath, getSafeRedirectPath } from "@/lib/auth-redirect";

async function uploadPhoto(file: File) {
  const key = process.env.NEXT_PUBLIC_IMGBB_KEY;
  if (!key) throw new Error("Photo uploads are not configured. Use a photo URL instead.");

  const body = new FormData();
  body.set("image", file);
  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`,
    { method: "POST", body },
  );
  const result: unknown = await response.json();

  if (
    !response.ok ||
    typeof result !== "object" ||
    result === null ||
    !("success" in result) ||
    result.success !== true ||
    !("data" in result) ||
    typeof result.data !== "object" ||
    result.data === null ||
    !("url" in result.data) ||
    typeof result.data.url !== "string"
  ) {
    throw new Error("We couldn’t upload that photo. Please try another image.");
  }

  return result.data.url;
}

export function RegisterForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoPending, setPhotoPending] = useState(false);

  async function handlePhotoUpload(file?: File) {
    if (!file) return;
    setPhotoPending(true);
    try {
      setPhotoUrl(await uploadPhoto(file));
      toast.success("Profile photo uploaded.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPhotoPending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const photo = String(formData.get("photo") ?? "").trim() || photoUrl;

    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      toast.error("Use at least 6 characters, with one uppercase and one lowercase letter.");
      return;
    }

    setPending(true);
    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        image: photo || undefined,
      });
      if (result.error) {
        toast.error(result.error.message || "Unable to create your account.");
        return;
      }

      toast.success("Account created. Welcome to PixelMart!");
      const safeRedirect = getSafeRedirectPath(redirectTo);
      router.replace(safeRedirect || getDashboardPath(result.data.user.role));
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard title="Create your account" description="Join the marketplace for independent digital makers.">
      <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-semibold">
          Name
          <input name="name" autoComplete="name" required className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Email
          <input name="email" type="email" autoComplete="email" required className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Profile photo URL <span className="font-normal text-[var(--ink-soft)]">(optional)</span>
          <input
            name="photo"
            type="url"
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
            placeholder="https://..."
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-semibold">
          Or upload a photo
          <input
            type="file"
            accept="image/*"
            disabled={photoPending}
            onChange={(event) => void handlePhotoUpload(event.target.files?.[0])}
            className="mt-2 block w-full text-sm text-[var(--ink-soft)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--surface-muted)] file:px-3 file:py-2 file:font-semibold file:text-[var(--foreground)]"
          />
          {photoPending ? <span className="mt-1 block text-xs">Uploading photo…</span> : null}
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            className={fieldClass}
          />
          <span className="mt-1 block text-xs font-normal text-[var(--ink-soft)]">
            At least 6 characters, including uppercase and lowercase letters.
          </span>
        </label>
        <button type="submit" disabled={pending || photoPending} className="pm-button pm-button-primary w-full">
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-[var(--ink-soft)]">
        Already have an account?{" "}
        <Link
          href={`/login${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}
          className="font-bold text-[var(--primary)] hover:underline"
        >
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
