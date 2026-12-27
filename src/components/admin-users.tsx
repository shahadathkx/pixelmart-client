"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import {
  adminFirst,
  adminPagination,
  adminQuery,
  adminRecords,
  adminText,
  formatAdminDate,
  type AdminPagination,
} from "@/lib/admin-data";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt?: string;
  phone?: string;
  image?: string;
  isBlocked: boolean;
};

function usersFrom(data: unknown): AdminUser[] {
  return adminRecords(data, "users").map((record, index) => {
    const id = adminText(adminFirst(record, "id", "_id"));
    const email = adminText(adminFirst(record, "email"));
    if (!id || !email) throw new Error(`The API returned an incomplete user (${index + 1}).`);
    const isBlocked = record.isBlocked === true || adminText(adminFirst(record, "status", "accountStatus"))?.toLowerCase() === "blocked";
    return {
      id,
      email,
      name: adminText(adminFirst(record, "name", "displayName")) ?? email,
      role: adminText(adminFirst(record, "role")) ?? "buyer",
      status: adminText(adminFirst(record, "status", "accountStatus")) ?? (isBlocked ? "blocked" : "active"),
      createdAt: adminText(adminFirst(record, "createdAt", "joinedAt")),
      phone: adminText(adminFirst(record, "phone")),
      image: adminText(adminFirst(record, "image", "avatar")),
      isBlocked,
    };
  });
}

function UserDetails({
  user,
  busy,
  actionError,
  onClose,
  onRoleChange,
  onToggleBlock,
}: {
  user: AdminUser;
  busy: boolean;
  actionError?: string | null;
  onClose: () => void;
  onRoleChange: (user: AdminUser, role: string) => void;
  onToggleBlock: (user: AdminUser) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close user details" />
      <section role="dialog" aria-modal="true" aria-labelledby="admin-user-title" className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><p className="section-eyebrow">User account</p><h2 id="admin-user-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{user.name}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close user details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button>
        </div>
        {user.image ? <div className="mt-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- User profile image is an external URL. */}
          <img src={user.image} alt="" className="h-16 w-16 rounded-full object-cover" />
        </div> : null}
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Email</dt><dd className="mt-1 break-all text-sm font-medium">{user.email}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Phone</dt><dd className="mt-1 text-sm font-medium">{user.phone ?? "—"}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Joined</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(user.createdAt ?? "")}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{user.status}</dd></div>
        </dl>
        {actionError ? <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{actionError}</p> : null}
        <label className="mt-6 block text-sm font-semibold">Role
          <select disabled={busy} value={user.role} onChange={(event) => onRoleChange(user, event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3">
            {["buyer", "seller", "admin"].map((role) => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
          </select>
        </label>
        <button type="button" disabled={busy} onClick={() => onToggleBlock(user)} className={`pm-button mt-5 ${user.isBlocked ? "pm-button-outline" : "bg-red-700 text-white hover:bg-red-800"}`}>
          {user.isBlocked ? "Unblock user" : "Block user"}
        </button>
      </section>
    </div>
  );
}

export function AdminUsers() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => adminQuery(page, { q: search, role, status }), [page, role, search, status]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; users: AdminUser[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/users?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const users = usersFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected users response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, users, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load users.";
        if (active) {
          setResult({ key: requestKey, users: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const users = loading ? [] : result?.users ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function updateUser(user: AdminUser, values: { role?: string; status?: string }, successMessage: string) {
    setBusy(true);
    setActionError(null);
    try {
      const response = await apiFetch<unknown>(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      if (!response.success) throw new Error(response.message);
      toast.success(successMessage);
      setSelected(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unable to update this user.";
      setActionError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function changeRole(user: AdminUser, nextRole: string) {
    if (nextRole === user.role) return;
    if (!window.confirm(`Change ${user.name}’s role from ${user.role} to ${nextRole}?`)) return;
    void updateUser(user, { role: nextRole }, "User role updated.");
  }

  function toggleBlock(user: AdminUser) {
    const nextStatus = user.isBlocked ? "active" : "blocked";
    const action = user.isBlocked ? "unblock" : "block";
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) return;
    void updateUser(user, { status: nextStatus }, `User ${user.isBlocked ? "unblocked" : "blocked"}.`);
  }

  return (
    <section className="space-y-5">
      <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 md:grid-cols-[minmax(14rem,1fr)_12rem_12rem_auto]">
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Search users<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name or email" className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] px-3 text-sm text-[var(--foreground)]" /></label>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Role<select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All roles</option>{["buyer", "seller", "admin"].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option><option value="active">Active</option><option value="blocked">Blocked</option></select></label>
        <button type="submit" className="pm-button pm-button-primary self-end">Search</button>
      </form>

      {actionError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{actionError}</p> : null}
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading users" className="space-y-3">{[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && users.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No users match these filters.</p> : null}
      {!loading && users.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">User</th><th className="px-4 py-4">Role</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Joined</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{users.map((user) => <tr key={user.id}>
              <td className="px-4 py-4"><span className="block font-semibold">{user.name}</span><span className="text-xs text-[var(--ink-soft)]">{user.email}</span></td>
              <td className="px-4 py-4 capitalize">{user.role}</td>
              <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.isBlocked ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{user.status}</span></td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminDate(user.createdAt ?? "")}</td>
              <td className="px-4 py-4"><div className="flex gap-3 whitespace-nowrap"><button type="button" onClick={() => { setSelected(user); setActionError(null); }} className="font-semibold text-[var(--primary)] hover:underline">Details</button><button type="button" disabled={busy} onClick={() => toggleBlock(user)} className="font-semibold text-red-700 hover:underline disabled:opacity-50">{user.isBlocked ? "Unblock" : "Block"}</button></div></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="User pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <UserDetails user={selected} busy={busy} actionError={actionError} onClose={() => setSelected(null)} onRoleChange={changeRole} onToggleBlock={toggleBlock} /> : null}
    </section>
  );
}
