"use client";

export type CatalogPagination = {
  page: number;
  totalPages: number;
  totalItems?: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function CatalogPaginationControls({
  pagination,
  onPageChange,
}: {
  pagination: CatalogPagination;
  onPageChange: (page: number) => void;
}) {
  if (pagination.totalPages <= 1) return null;

  return (
    <nav aria-label="Product pages" className="mt-10 flex items-center justify-center gap-3">
      <button
        type="button"
        className="pm-button pm-button-outline"
        disabled={!pagination.hasPreviousPage}
        onClick={() => onPageChange(pagination.page - 1)}
      >
        Previous
      </button>
      <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">
        Page {pagination.page} of {pagination.totalPages}
      </span>
      <button
        type="button"
        className="pm-button pm-button-outline"
        disabled={!pagination.hasNextPage}
        onClick={() => onPageChange(pagination.page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
