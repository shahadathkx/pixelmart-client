"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";

function signedUrlFrom(data: unknown): string {
  const record = isJsonRecord(data)
    ? isJsonRecord(data.download)
      ? data.download
      : data
    : undefined;
  const value = typeof data === "string"
    ? data
    : record?.signedUrl ?? record?.downloadUrl ?? record?.url;
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("The server did not return a download link.");
  }
  const rawUrl = value.trim();
  if (rawUrl.startsWith("/") && !rawUrl.startsWith("//")) return rawUrl;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("The server returned an invalid download link.");
  }
  if (url.protocol !== "https:") {
    throw new Error("The server returned an insecure download link.");
  }
  return url.toString();
}

export function DownloadButton({ productId }: { productId: string }) {
  const [pending, setPending] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  async function getDownloadUrl() {
    setPending(true);
    try {
      const response = await apiFetch<unknown>(
        `/api/downloads/${encodeURIComponent(productId)}/signed-url`,
      );
      if (!response.success) throw new Error(response.message);
      setDownloadUrl(signedUrlFrom(response.data));
      toast.success("Secure download link is ready.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to prepare this download.");
    } finally {
      setPending(false);
    }
  }

  if (downloadUrl) {
    return (
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="whitespace-nowrap text-sm font-semibold text-[var(--primary)] hover:underline"
      >
        Download file
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={getDownloadUrl}
      className="whitespace-nowrap text-sm font-semibold text-[var(--primary)] hover:underline disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "Preparing…" : "Get download"}
    </button>
  );
}
