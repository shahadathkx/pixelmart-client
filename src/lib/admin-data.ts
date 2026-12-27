import { isJsonRecord } from "@/lib/commerce-data";

export type AdminPagination = {
  page: number;
  totalPages: number;
  totalItems?: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function adminFirst(record: Record<string, unknown>, ...keys: string[]) {
  return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null);
}

export function adminText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (isJsonRecord(value)) return adminText(adminFirst(value, "name", "title", "label"));
  return undefined;
}

export function adminNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.replace(/[,$\s]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  if (isJsonRecord(value)) return adminNumber(adminFirst(value, "value", "total", "count", "amount"));
  return undefined;
}

export function adminRecords(data: unknown, ...keys: string[]): Record<string, unknown>[] {
  const rows = Array.isArray(data)
    ? data
    : isJsonRecord(data)
      ? adminFirst(data, ...keys, "items", "results", "data")
      : undefined;
  if (!Array.isArray(rows) || !rows.every(isJsonRecord)) {
    throw new Error("The API returned an unexpected list response.");
  }
  return rows;
}

export function adminPagination(data: unknown, requestedPage: number): AdminPagination {
  if (!isJsonRecord(data)) throw new Error("The API response is missing pagination.");
  const page = adminNumber(adminFirst(data, "currentPage", "page")) ?? requestedPage;
  const totalPages = adminNumber(adminFirst(data, "totalPages", "pages")) ?? 1;
  const totalItems = adminNumber(adminFirst(data, "totalItems", "total", "count"));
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

export function adminQuery(page: number, values: Record<string, string>, limit = 10) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  Object.entries(values).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params.toString();
}

export function formatAdminDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function formatAdminMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
}
