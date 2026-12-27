import { apiFetch } from "@/lib/api";

type JsonRecord = Record<string, unknown>;

export type Product = {
  id: string;
  name: string;
  category: string;
  thumbnail?: string;
  price: number;
  discountPrice?: number;
  currency: string;
  seller: string;
  sellerId?: string;
  rating?: number;
  description?: string;
  shortDescription?: string;
  images?: string[];
  fileType?: string;
  fileSize?: string;
  tags: string[];
  updatedAt?: string;
  salesCount?: number;
  reviewCount?: number;
};

export type Creator = {
  id: string;
  name: string;
  avatar?: string;
  bio?: string;
  productsCount?: number;
  rating?: number;
};

export type CustomerReview = {
  id: string;
  reviewer: string;
  avatar?: string;
  rating: number;
  comment: string;
  product: string;
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstValue(record: JsonRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function displayText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  if (isRecord(value)) {
    const nested = firstValue(value, "name", "title", "label", "username");
    return typeof nested === "string" ? nested : undefined;
  }
  return undefined;
}

function numericValue(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  if (isRecord(value)) {
    return numericValue(firstValue(value, "average", "value", "amount", "rating"));
  }
  return undefined;
}

function imageValue(record: JsonRecord, ...keys: string[]): string | undefined {
  const value = firstValue(record, ...keys);
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === "string") return entry;
      if (isRecord(entry)) {
        const nested = firstValue(entry, "url", "src", "secure_url", "image");
        if (typeof nested === "string") return nested;
      }
    }
    return undefined;
  }
  if (isRecord(value)) {
    const nested = firstValue(value, "url", "src", "secure_url");
    return typeof nested === "string" ? nested : undefined;
  }
  return undefined;
}

function imageValues(record: JsonRecord, ...keys: string[]): string[] {
  const value = firstValue(record, ...keys);
  if (!Array.isArray(value)) {
    const image = imageValue(record, ...keys);
    return image ? [image] : [];
  }
  return value.flatMap((entry) => {
    if (typeof entry === "string") return [entry];
    if (!isRecord(entry)) return [];
    const image = firstValue(entry, "url", "src", "secure_url", "image");
    return typeof image === "string" ? [image] : [];
  });
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const text = displayText(entry);
    return text ? [text] : [];
  });
}

function requiredText(record: JsonRecord, keys: string[], label: string) {
  const value = displayText(firstValue(record, ...keys));
  if (!value) throw new Error(`The API returned an item without ${label}.`);
  return value;
}

function recordsFrom(data: unknown, keys: string[]): JsonRecord[] {
  let list: unknown = data;
  if (isRecord(data)) {
    list = firstValue(data, ...keys, "items", "results", "data");
  }
  if (!Array.isArray(list)) {
    throw new Error("The API returned an unexpected list response.");
  }
  if (!list.every(isRecord)) {
    throw new Error("The API returned an invalid item in a list.");
  }
  return list;
}

export async function fetchApiList<T>(
  path: string,
  keys: string[],
  normalize: (record: JsonRecord, index: number) => T,
): Promise<T[]> {
  const response = await apiFetch<unknown>(path, {}, { auth: false });
  if (!response.success) {
    throw new Error(response.message);
  }
  return recordsFrom(response.data, keys).map(normalize);
}

export function normalizeProduct(record: JsonRecord, index: number): Product {
  const seller = firstValue(record, "seller", "creator", "user", "owner");
  const rating =
    numericValue(firstValue(record, "rating", "averageRating", "avgRating")) ??
    (isRecord(record.reviews) ? numericValue(record.reviews.average) : undefined);
  const price = numericValue(firstValue(record, "price", "amount"));
  if (price === undefined) {
    throw new Error(`The API returned a product without a price (${index + 1}).`);
  }
  const sellerId =
    (isRecord(seller) &&
      displayText(firstValue(seller, "id", "_id", "userId", "sellerId"))) ||
    displayText(firstValue(record, "sellerId", "creatorId", "ownerId"));

  return {
    id: requiredText(record, ["id", "_id", "slug"], `product id (${index + 1})`),
    name: requiredText(record, ["name", "title"], "product name"),
    category: displayText(firstValue(record, "category", "categoryName", "type")) ?? "Digital asset",
    thumbnail: imageValue(
      record,
      "thumbnail",
      "thumbnailUrl",
      "image",
      "coverImage",
      "previewImage",
      "previews",
    ),
    price,
    discountPrice: numericValue(
      firstValue(record, "discountPrice", "discountedPrice", "salePrice"),
    ),
    currency: displayText(firstValue(record, "currency", "currencyCode")) ?? "USD",
    seller:
      displayText(firstValue(record, "sellerName", "creatorName")) ??
      (isRecord(seller) ? displayText(firstValue(seller, "name", "username")) : undefined) ??
      "PixelMart creator",
    sellerId,
    rating,
    description: displayText(firstValue(record, "description", "fullDescription", "details")),
    shortDescription: displayText(
      firstValue(record, "shortDescription", "summary", "subtitle", "tagline"),
    ),
    images: imageValues(record, "images", "gallery", "previews", "previewImages"),
    fileType: displayText(firstValue(record, "fileType", "format", "fileFormat")),
    fileSize: displayText(firstValue(record, "fileSize", "size", "file_size")),
    tags: textList(firstValue(record, "tags", "keywords")),
    updatedAt: displayText(firstValue(record, "updatedAt", "lastUpdated", "updated_at")),
    salesCount: numericValue(
      firstValue(record, "salesCount", "totalSales", "downloads", "purchaseCount"),
    ),
    reviewCount: numericValue(
      firstValue(record, "reviewCount", "reviewsCount", "totalReviews"),
    ),
  };
}

export function normalizeCreator(record: JsonRecord, index: number): Creator {
  const rating = numericValue(firstValue(record, "rating", "averageRating", "avgRating"));
  return {
    id: requiredText(record, ["id", "_id", "slug"], `creator id (${index + 1})`),
    name: requiredText(record, ["name", "displayName", "username"], "creator name"),
    avatar: imageValue(record, "avatar", "image", "photo", "profileImage"),
    bio: displayText(firstValue(record, "bio", "description", "tagline")),
    productsCount: numericValue(
      firstValue(record, "productsCount", "productCount", "totalProducts", "approvedProductCount"),
    ),
    rating,
  };
}

export function normalizeReview(record: JsonRecord, index: number): CustomerReview {
  const reviewer = firstValue(record, "reviewer", "user", "customer", "author");
  const product = firstValue(record, "product", "productName", "item");
  const rating = numericValue(firstValue(record, "rating", "stars", "score"));
  if (rating === undefined) {
    throw new Error(`The API returned a review without a rating (${index + 1}).`);
  }

  return {
    id: requiredText(record, ["id", "_id"], `review id (${index + 1})`),
    reviewer:
      displayText(firstValue(record, "reviewerName", "userName", "customerName")) ??
      (isRecord(reviewer) ? displayText(firstValue(reviewer, "name", "username")) : undefined) ??
      "Customer",
    avatar:
      imageValue(record, "reviewerAvatar", "avatar", "userImage") ??
      (isRecord(reviewer) ? imageValue(reviewer, "image", "avatar", "photo") : undefined),
    rating: Math.max(0, Math.min(5, rating)),
    comment: requiredText(record, ["comment", "content", "review", "body"], "review comment"),
    product:
      displayText(firstValue(record, "productName", "itemName")) ??
      (isRecord(product) ? displayText(firstValue(product, "name", "title")) : undefined) ??
      "Digital asset",
  };
}
