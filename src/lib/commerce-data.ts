import { normalizeProduct, type Product } from "@/lib/home-data";

export type CommerceItem = {
  id: string;
  product: Product;
  quantity: number;
};

export function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function recordsFrom(data: unknown, keys: string[]): Record<string, unknown>[] {
  let value: unknown = data;
  for (let depth = 0; depth < 3; depth += 1) {
    if (Array.isArray(value)) {
      if (!value.every(isJsonRecord)) {
        throw new Error("The API returned an invalid item in a list.");
      }
      return value;
    }
    if (!isJsonRecord(value)) break;
    const record = value;
    const nextKey = [...keys, "items", "results", "products", "data"].find(
      (key) => record[key] !== undefined && record[key] !== null,
    );
    if (!nextKey) break;
    value = record[nextKey];
  }
  throw new Error("The API returned an unexpected list response.");
}

function firstValue(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function productFromItem(item: Record<string, unknown>, index: number): Product {
  const nested = firstValue(item, "product", "productDetails", "asset");
  const productRecord = isJsonRecord(nested) ? nested : item;
  const productId = firstValue(
    productRecord,
    "id",
    "_id",
    "slug",
  ) ?? firstValue(item, "productId", "product_id");
  const merged = {
    ...item,
    ...productRecord,
    ...(productId !== undefined ? { id: productId } : {}),
  };
  return normalizeProduct(merged, index);
}

export function normalizeCommerceItems(
  data: unknown,
  keys: string[],
): CommerceItem[] {
  return recordsFrom(data, keys).map((item, index) => {
    const product = productFromItem(item, index);
    const quantityValue = Number(firstValue(item, "quantity", "count") ?? 1);
    const quantity =
      Number.isInteger(quantityValue) && quantityValue > 0 ? quantityValue : 1;
    const id = firstValue(item, "id", "_id", "itemId");
    return {
      id: typeof id === "string" ? id : product.id,
      product,
      quantity,
    };
  });
}

export function numberFrom(
  record: Record<string, unknown> | undefined,
  ...keys: string[]
): number | undefined {
  if (!record) return undefined;
  const value = firstValue(record, ...keys);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}
