"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { uploadImageToImgbb } from "@/lib/image-upload";
import { isJsonRecord } from "@/lib/commerce-data";
import { firstValue, sellerText } from "@/lib/seller-data";

type Category = { id: string; name: string };

const acceptedExtensions = [
  "zip", "pdf", "png", "jpg", "jpeg", "svg", "mp3", "wav", "mp4",
  "psd", "ai", "fig", "ttf", "otf", "woff", "woff2", "tar.gz", "tar", "gz", "7z", "rar",
];
const maxProductFileSize = 500 * 1024 * 1024;
const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--primary)]";

function categoriesFrom(data: unknown): Category[] {
  const values = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? firstValue(data, "categories", "items", "results")
      : undefined;
  if (!Array.isArray(values) || !values.every(isJsonRecord)) {
    if (Array.isArray(values) && values.every((entry) => typeof entry === "string")) {
      return values.flatMap((entry) => entry.trim() ? [{ id: entry, name: entry }] : []);
    }
    throw new Error("The API returned an unexpected categories response.");
  }
  return values.flatMap((entry) => {
    const id = sellerText(firstValue(entry, "id", "_id", "slug"));
    const name = sellerText(firstValue(entry, "name", "title", "label"));
    return id && name ? [{ id, name }] : [];
  });
}

function fileExtension(file: File) {
  return acceptedExtensions.find((extension) => file.name.toLowerCase().endsWith(`.${extension}`));
}

function validateProductFile(file: File) {
  if (!fileExtension(file)) {
    throw new Error("Choose a supported file: ZIP, PDF, images, audio/video, design files, fonts, or source archives.");
  }
  if (file.size > maxProductFileSize) {
    throw new Error("Product files must be 500 MB or smaller.");
  }
  if (file.size === 0) throw new Error("The product file is empty.");
}

async function uploadProductFile(file: File, onProgress: (progress: number) => void): Promise<string> {
  const response = await apiFetch<unknown>("/api/uploads/signed-url", {
    method: "POST",
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type || "application/octet-stream",
      fileSize: file.size,
    }),
  });
  if (!response.success || !isJsonRecord(response.data)) {
    throw new Error(response.message || "Unable to prepare product file upload.");
  }
  const data = isJsonRecord(response.data.upload) ? response.data.upload : response.data;
  const uploadUrl = sellerText(firstValue(data, "uploadUrl", "signedUrl", "url"));
  const fileUrl = sellerText(firstValue(data, "fileUrl", "publicUrl", "fileKey", "storageKey", "key", "path"));
  const rawHeaders = data.headers;
  const headers = isJsonRecord(rawHeaders)
    ? Object.fromEntries(Object.entries(rawHeaders).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
    : {};
  if (!uploadUrl || !fileUrl) {
    throw new Error("The upload service returned an incomplete signed upload response.");
  }
  const target = new URL(uploadUrl);
  if (target.protocol !== "https:") throw new Error("The upload service returned an insecure URL.");
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", target.toString());
    request.withCredentials = false;
    const signedContentType = Object.entries(headers).find(([name]) => name.toLowerCase() === "content-type")?.[1];
    request.setRequestHeader("Content-Type", signedContentType ?? (file.type || "application/octet-stream"));
    Object.entries(headers)
      .filter(([name]) => name.toLowerCase() !== "content-type")
      .forEach(([name, value]) => request.setRequestHeader(name, value));
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
    });
    request.addEventListener("load", () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`Product upload failed with status ${request.status}.`));
    });
    request.addEventListener("error", () => reject(new Error("The secure upload connection failed.")));
    request.addEventListener("abort", () => reject(new Error("The product upload was canceled.")));
    request.send(file);
  });
  onProgress(100);
  return fileUrl;
}

function addTags(input: string, tags: string[]) {
  const additions = input.split(/[,\n]/).map((tag) => tag.trim()).filter(Boolean);
  return Array.from(new Set([...tags, ...additions]));
}

export function SellerProductForm() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [thumbnailPending, setThumbnailPending] = useState(false);
  const [previewsPending, setPreviewsPending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/categories", {}, { auth: false })
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const values = categoriesFrom(response.data);
        if (active) {
          setCategories(values);
          setCategoryId((current) => current || values[0]?.id || "");
        }
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load categories.";
        if (active) {
          setCategoryError(message);
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, []);

  async function handleThumbnail(selected?: File) {
    if (!selected) return;
    setThumbnailPending(true);
    try {
      setThumbnail(await uploadImageToImgbb(selected));
      toast.success("Thumbnail uploaded.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to upload thumbnail.");
    } finally {
      setThumbnailPending(false);
    }
  }

  async function handlePreviews(selected: FileList | null) {
    if (!selected?.length) return;
    setPreviewsPending(true);
    try {
      const urls = await Promise.all(Array.from(selected).map(uploadImageToImgbb));
      setPreviews((current) => Array.from(new Set([...current, ...urls])));
      toast.success("Preview images uploaded.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to upload preview images.");
    } finally {
      setPreviewsPending(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanShortDescription = shortDescription.trim();
    const cleanDescription = description.trim();
    const cleanPrice = Number(price);
    if (!categoryId || !cleanName || !cleanShortDescription || !cleanDescription || !Number.isFinite(cleanPrice) || cleanPrice < 0 || !thumbnail || !file) {
      toast.error("Complete the required fields, upload a thumbnail, and choose a product file.");
      return;
    }
    try {
      validateProductFile(file);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The product file is invalid.");
      return;
    }
    if (thumbnailPending || previewsPending) {
      toast.error("Wait for image uploads to finish.");
      return;
    }

    setPending(true);
    try {
      setUploadingFile(true);
      setUploadProgress(0);
      const fileUrl = await uploadProductFile(file, setUploadProgress);
      setUploadingFile(false);
      const response = await apiFetch<unknown>("/api/seller/products", {
        method: "POST",
        body: JSON.stringify({
          name: cleanName,
          categoryId,
          category: categories.find((category) => category.id === categoryId)?.name,
          shortDescription: cleanShortDescription,
          description: cleanDescription,
          price: cleanPrice,
          thumbnail,
          images: previews,
          tags,
          fileUrl,
          fileType: fileExtension(file)?.toUpperCase(),
          fileSize: file.size,
          status: "pending",
        }),
      });
      if (!response.success) throw new Error(response.message);
      toast.success("Product submitted for approval.");
      router.replace("/dashboard/seller/products");
      router.refresh();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to submit your product.");
    } finally {
      setPending(false);
      setUploadingFile(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="section-eyebrow">Seller studio</p>
          <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">Add a product</h2>
        </div>
        <Link href="/dashboard/seller/products" className="text-sm font-semibold text-[var(--primary)] hover:underline">My products</Link>
      </header>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-7">
        <label className="block text-sm font-semibold">
          Product name
          <input required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
        </label>

        <label className="block text-sm font-semibold">
          Category
          <select required disabled={Boolean(categoryError) || categories.length === 0} value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={fieldClass}>
            {categories.length === 0 ? <option value="">{categoryError ? "Categories unavailable" : "Loading categories…"}</option> : null}
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          {categoryError ? <span className="mt-1 block text-xs text-red-700">{categoryError}</span> : null}
        </label>

        <label className="block text-sm font-semibold">
          Short description
          <input required maxLength={180} value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} className={fieldClass} />
        </label>
        <label className="block text-sm font-semibold">
          Full description
          <textarea required rows={6} value={description} onChange={(event) => setDescription(event.target.value)} className={`${fieldClass} min-h-32`} />
        </label>

        <label className="block text-sm font-semibold">
          Price (USD)
          <input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className={fieldClass} />
        </label>

        <label className="block text-sm font-semibold">
          Thumbnail image
          <input required type="file" accept="image/*" disabled={thumbnailPending} onChange={(event) => void handleThumbnail(event.target.files?.[0])} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--surface-muted)] file:px-3 file:py-2 file:font-semibold" />
          {thumbnailPending ? <span className="mt-1 block text-xs text-[var(--ink-soft)]">Uploading thumbnail…</span> : null}
        </label>
        {thumbnail ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- Image URLs are returned by ImgBB. */}
            <img src={thumbnail} alt="Product thumbnail preview" className="h-20 w-28 rounded-xl object-cover" />
            <button type="button" onClick={() => setThumbnail("")} className="text-sm font-semibold text-red-700 hover:underline">Remove thumbnail</button>
          </div>
        ) : null}

        <label className="block text-sm font-semibold">
          Preview images <span className="font-normal text-[var(--ink-soft)]">(optional)</span>
          <input type="file" multiple accept="image/*" disabled={previewsPending} onChange={(event) => void handlePreviews(event.target.files)} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--surface-muted)] file:px-3 file:py-2 file:font-semibold" />
          {previewsPending ? <span className="mt-1 block text-xs text-[var(--ink-soft)]">Uploading previews…</span> : null}
        </label>
        {previews.length ? <div className="flex flex-wrap gap-3">{previews.map((url) => <div key={url} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- Image URLs are returned by ImgBB. */}
          <img src={url} alt="Product preview" className="h-20 w-28 rounded-xl object-cover" />
          <button type="button" aria-label="Remove preview image" onClick={() => setPreviews((items) => items.filter((item) => item !== url))} className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-white text-red-700 shadow">×</button>
        </div>)}</div> : null}

        <div>
          <label htmlFor="seller-product-tags" className="block text-sm font-semibold">Tags <span className="font-normal text-[var(--ink-soft)]">(optional)</span></label>
          <input id="seller-product-tags" value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              setTags((current) => addTags(tagInput, current));
              setTagInput("");
            }
          }} placeholder="Add a tag and press Enter" className={fieldClass} />
          {tags.length ? <ul className="mt-2 flex flex-wrap gap-2">{tags.map((tag) => <li key={tag} className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs">{tag}<button type="button" aria-label={`Remove ${tag} tag`} className="ml-2 font-bold" onClick={() => setTags((current) => current.filter((value) => value !== tag))}>×</button></li>)}</ul> : null}
        </div>

        <label className="block text-sm font-semibold">
          Product file
          <input type="file" required accept={acceptedExtensions.map((extension) => `.${extension}`).join(",")} onChange={(event) => {
            const selected = event.target.files?.[0] ?? null;
            if (!selected) return;
            try {
              validateProductFile(selected);
              setFile(selected);
            } catch (cause) {
              setFile(null);
              event.target.value = "";
              toast.error(cause instanceof Error ? cause.message : "The product file is invalid.");
            }
          }} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--surface-muted)] file:px-3 file:py-2 file:font-semibold" />
          <span className="mt-1 block text-xs font-normal text-[var(--ink-soft)]">
            {file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB` : "ZIP, PDF, common image/audio/video/design/font files and archives; up to 500 MB."}
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-5">
          <button type="submit" disabled={pending || thumbnailPending || previewsPending || Boolean(categoryError) || categories.length === 0} className="pm-button pm-button-primary">
            {uploadingFile ? "Uploading file…" : pending ? "Saving product…" : "Submit for approval"}
          </button>
          <span className="text-xs text-[var(--ink-soft)]">New products are saved with Pending status for review.</span>
        </div>
        {uploadingFile ? <div role="status" aria-label="Uploading private product file" className="space-y-2">
          <div className="flex justify-between text-xs text-[var(--ink-soft)]"><span>Secure file upload</span><span>{uploadProgress}%</span></div>
          <div
            role="progressbar"
            aria-label="Product file upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploadProgress}
            className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]"
          >
            <div className="h-full rounded-full bg-[var(--primary)] transition-[width]" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div> : null}
      </form>
    </div>
  );
}
