import { isJsonRecord } from "@/lib/commerce-data";

export type SellerPagination = {
  page: number;
  totalPages: number;
  totalItems?: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function firstValue(record: Record<string, unknown>, ...keys: string[]) {
  return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null);
}

export function sellerText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (isJsonRecord(value)) return sellerText(firstValue(value, "name", "title", "label"));
  return undefined;
}

export function sellerNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  if (isJsonRecord(value)) {
    return sellerNumber(firstValue(value, "value", "total", "count", "amount", "average"));
  }
  return undefined;
}

export function sellerRecords(data: unknown, ...keys: string[]): Record<string, unknown>[] {
  const rows = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? firstValue(data, ...keys, "items", "results", "data")
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The API returned an unexpected list response.");
  }
  return rows;
}

export function sellerPagination(data: unknown, requestedPage: number): SellerPagination {
  if (!isJsonRecord(data)) throw new Error("The API response is missing pagination.");
  const page = sellerNumber(firstValue(data, "currentPage", "page")) ?? requestedPage;
  const totalPages = sellerNumber(firstValue(data, "totalPages", "pages")) ?? 1;
  const totalItems = sellerNumber(firstValue(data, "totalItems", "total", "count"));
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(totalPages) || totalPages < 1) {
    throw new Error("The API returned invalid pagination.");
  }
  return {
    page,
    totalPages,
    totalItems,
    hasNextPage: typeof data.hasNextPage === "boolean" ? data.hasNextPage : page < totalPages,
    hasPreviousPage: typeof data.hasPreviousPage === "boolean" ? data.hasPreviousPage : page > 1,
  };
}

export function sellerCurrency(value: unknown): string {
  return sellerText(value) ?? "USD";
}
