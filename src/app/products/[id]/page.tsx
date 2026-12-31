import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductDetails } from "@/components/product-details";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const fetchProductRecord = cache(async (id: string): Promise<JsonRecord | null> => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_URL must be configured.");

  const response = await fetch(
    `${baseUrl}/api/products/${encodeURIComponent(id)}`,
    { headers: { Accept: "application/json" }, cache: "no-store" },
  );
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Unable to load product details (status ${response.status}).`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || payload.success !== true || !("data" in payload)) {
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "The server returned an invalid product response.";
    throw new Error(message);
  }

  const data = payload.data;
  const record =
    isRecord(data) && isRecord(data.product)
      ? data.product
      : isRecord(data) && isRecord(data.item)
        ? data.item
        : data;
  if (!isRecord(record)) throw new Error("The server returned an invalid product.");
  return record;
});

function productText(record: JsonRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await fetchProductRecord(id);
  if (!record) return { title: "Product not found" };

  const name = productText(record, "name", "title") ?? "Digital product";
  const description =
    productText(record, "shortDescription", "summary", "description") ??
    `Discover ${name} from an independent creator on PixelMart.`;
  const image = productText(record, "thumbnail", "thumbnailUrl", "image", "coverImage");

  return {
    title: name,
    description,
    openGraph: {
      title: name,
      description,
      ...(image ? { images: [image] } : {}),
      type: "article",
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchProductRecord(id);
  if (!product) notFound();

  return <ProductDetails key={id} productRecord={product} />;
}
