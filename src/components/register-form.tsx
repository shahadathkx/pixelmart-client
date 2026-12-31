"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AuthCard, errorMessage, fieldClass } from "@/components/auth-form-shared";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/hooks/use-auth";
import { getDashboardPath } from "@/lib/auth-redirect";
import { uploadImageToImgbb } from "@/lib/image-upload";

export function RegisterForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const { session, isPending: sessionPending } = useAuth();
  const [pending, setPending] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoPending, setPhotoPending] = useState(false);
  const redirectStarted = useRef(false);

  useEffect(() => {
    if (sessionPending || !session || redirectStarted.current) return;
    redirectStarted.current = true;

    const redirectToDashboard = async () => {
      let role: string | undefined = session.user.role;
      if (!role) {
        const refreshedSession = await authClient.getSession({
          fetchOptions: { cache: "no-store" },
        });
        role = refreshedSession.data?.user.role;
      }
      router.replace(getDashboardPath(role));
      router.refresh();
    };

    void redirectToDashboard();
  }, [router, session, sessionPending]);

  async function handlePhotoUpload(file?: File) {
    if (!file) return;
    setPhotoPending(true);
    try {
      setPhotoUrl(await uploadImageToImgbb(file));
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
      let role = session?.user.role;
      if (!role) {
        const refreshedSession = await authClient.getSession({
          fetchOptions: { cache: "no-store" },
        });
        role = refreshedSession.data?.user.role;
      }
      redirectStarted.current = true;
      router.replace(getDashboardPath(role));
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
