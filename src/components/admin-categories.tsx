"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import { adminFirst, adminNumber, adminPagination, adminQuery, adminRecords, adminText, type AdminPagination } from "@/lib/admin-data";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: string;
  productCount?: number;
};

function categoriesFrom(data: unknown): Category[] {
  return adminRecords(data, "categories").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id"));
    const name = adminText(adminFirst(record, "name", "title"));
    if (!id || !name) throw new Error(`The API returned an incomplete category (${index + 1}).`);
    return {
      id,
      name,
      slug: adminText(adminFirst(record, "slug")) ?? "",
      description: adminText(adminFirst(record, "description", "summary")) ?? "",
      status: adminText(adminFirst(record, "status")) ?? "active",
      productCount: adminNumber(adminFirst(record, "productCount", "productsCount", "totalProducts")),
    };
  });
}

function CategoryDialog({ category, busy, onClose, onSubmit }: {
  category: Category | null;
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: { name: string; slug: string; description: string; status: string }) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [status, setStatus] = useState(category?.status ?? "active");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = (slug.trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    if (!cleanName || !cleanSlug) {
      toast.error("Enter a category name and valid slug.");
      return;
    }
    onSubmit({ name: cleanName, slug: cleanSlug, description: description.trim(), status });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close category form" />
      <form role="dialog" aria-modal="true" aria-labelledby="category-form-title" onSubmit={submit} className="relative z-10 w-full max-w-xl space-y-4 rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div><p className="section-eyebrow">Marketplace taxonomy</p><h2 id="category-form-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{category ? "Edit category" : "Add category"}</h2></div>
        <label className="block text-sm font-semibold">Name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3" /></label>
        <label className="block text-sm font-semibold">Slug<input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from name if empty" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3" /></label>
        <label className="block text-sm font-semibold">Description<textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] p-3" /></label>
        {category ? <label className="block text-sm font-semibold">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3"><option value="active">Active</option><option value="inactive">Inactive</option></select></label> : null}
        <div className="flex gap-2"><button type="submit" disabled={busy} className="pm-button pm-button-primary">{busy ? "Saving…" : category ? "Save category" : "Create category"}</button><button type="button" disabled={busy} onClick={onClose} className="pm-button pm-button-outline">Cancel</button></div>
      </form>
    </div>
  );
}

export function AdminCategories() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => adminQuery(page, { q: search }), [page, search]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; categories: Category[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/categories?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const categories = categoriesFrom(response.data);
        if (!isJsonRecord(response.data)) {
          throw new Error("The API returned an unexpected categories response.");
        }
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, categories, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load categories.";
        if (active) {
          setResult({ key: requestKey, categories: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const categories = loading ? [] : result?.categories ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function saveCategory(values: { name: string; slug: string; description: string; status: string }) {
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(
        selected ? `/api/admin/categories/${encodeURIComponent(selected.id)}` : "/api/admin/categories",
        { method: selected ? "PATCH" : "POST", body: JSON.stringify(values) },
      );
      if (!response.success) throw new Error(response.message);
      toast.success(selected ? "Category updated." : "Category created.");
      setDialogOpen(false);
      setSelected(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to save this category.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (!window.confirm(`Delete category “${category.name}”?`)) return;
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/categories/${encodeURIComponent(category.id)}`, { method: "DELETE" });
      if (!response.success) throw new Error(response.message);
      toast.success("Category deleted.");
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to delete this category.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">Create and maintain the categories used across the marketplace.</p>
        <button type="button" onClick={() => { setSelected(null); setDialogOpen(true); }} className="pm-button pm-button-primary">Add category</button>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="flex flex-wrap gap-3 rounded-2xl border border-[var(--line)] bg-white p-4">
        <label className="min-w-52 flex-1 text-xs font-semibold text-[var(--ink-soft)]">Search categories<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name or slug" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--foreground)]" /></label>
        <button type="submit" className="pm-button pm-button-outline self-end">Search</button>
      </form>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading categories" className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && categories.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No categories match your search.</p> : null}
      {!loading && categories.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Category</th><th className="px-4 py-4">Slug</th><th className="px-4 py-4">Products</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{categories.map((category) => <tr key={category.id}>
              <td className="px-4 py-4"><span className="block font-semibold">{category.name}</span><span className="mt-1 block max-w-80 truncate text-xs text-[var(--ink-soft)]">{category.description || "—"}</span></td>
              <td className="px-4 py-4">{category.slug || "—"}</td>
              <td className="px-4 py-4">{category.productCount ?? "—"}</td>
              <td className="px-4 py-4 capitalize">{category.status}</td>
              <td className="px-4 py-4"><div className="flex gap-3 whitespace-nowrap"><button type="button" onClick={() => { setSelected(category); setDialogOpen(true); }} className="font-semibold text-[var(--primary)] hover:underline">Edit</button><button type="button" disabled={busy} onClick={() => void deleteCategory(category)} className="font-semibold text-red-700 hover:underline">Delete</button></div></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Category pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {dialogOpen ? <CategoryDialog category={selected} busy={busy} onClose={() => { setDialogOpen(false); setSelected(null); }} onSubmit={(values) => void saveCategory(values)} /> : null}
    </section>
  );
}
