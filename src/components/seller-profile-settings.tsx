"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";

type AuthUser = NonNullable<ReturnType<typeof useAuth>["user"]>;

function SellerProfileForm({ user }: { user: AuthUser }) {
  const [name, setName] = useState(user.name ?? "");
  const [image, setImage] = useState(user.image ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanImage = image.trim();
    if (!cleanName) {
      toast.error("Your public name is required.");
      return;
    }
    if (cleanImage) {
      try {
        const url = new URL(cleanImage);
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          toast.error("Enter a valid profile image URL.");
          return;
        }
      } catch {
        toast.error("Enter a valid profile image URL.");
        return;
      }
    }

    setPending(true);
    try {
      const result = await authClient.updateUser({
        name: cleanName,
        image: cleanImage,
        phone: phone.trim(),
        bio: bio.trim(),
      });
      if (result.error) {
        toast.error(result.error.message || "Unable to update your seller profile.");
        return;
      }
      toast.success("Your seller profile was updated.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to update your seller profile.");
    } finally {
      setPending(false);
    }
  }

  const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--primary)]";
  const publicProfileUrl = `/sellers/${encodeURIComponent(user.id)}`;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">Manage the details customers see on your public seller profile.</p>
        <Link href={publicProfileUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[var(--primary)] hover:underline">View public profile ↗</Link>
      </div>

      <section aria-label="Seller account details" className="grid gap-4 rounded-2xl border border-[var(--line)] bg-white p-5 sm:grid-cols-3 sm:p-6">
        <div><p className="text-xs text-[var(--ink-soft)]">Email</p><p className="mt-1 break-all text-sm font-medium">{user.email}</p></div>
        <div><p className="text-xs text-[var(--ink-soft)]">Role</p><p className="mt-1 text-sm font-medium capitalize">{user.role ?? "seller"}</p></div>
        <div><p className="text-xs text-[var(--ink-soft)]">Account status</p><p className="mt-1 text-sm font-medium capitalize">{user.status ?? "active"}</p></div>
      </section>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <label className="block text-sm font-semibold">
          Public name
          <input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Profile image URL
          <input type="url" inputMode="url" placeholder="https://…" value={image} onChange={(event) => setImage(event.target.value)} className={fieldClass} />
        </label>
        {image.trim() ? <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- Seller profile images are user supplied. */}
          <img src={image} alt="Seller profile preview" className="h-14 w-14 rounded-full object-cover" />
          <span className="text-xs text-[var(--ink-soft)]">Preview</span>
        </div> : null}
        <label className="block text-sm font-semibold">
          Contact phone
          <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Bio
          <textarea rows={5} value={bio} onChange={(event) => setBio(event.target.value)} className={`${fieldClass} min-h-28`} />
        </label>
        <button type="submit" disabled={pending} className="pm-button pm-button-primary">{pending ? "Saving…" : "Save profile"}</button>
      </form>
    </div>
  );
}

export function SellerProfileSettings() {
  const { user, isPending, error } = useAuth();

  if (isPending) return <div role="status" aria-label="Loading seller profile" className="h-72 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />;
  if (error || !user) return <p role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error?.message ?? "Unable to load your seller profile."}</p>;

  return <SellerProfileForm key={user.id} user={user} />;
}
