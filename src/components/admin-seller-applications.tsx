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

type Application = {
  id: string;
  sellerName: string;
  email: string;
  storeName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  portfolioLink: string;
  experienceNote: string;
  status: string;
  adminNote?: string;
  createdAt?: string;
};

function applicationsFrom(data: unknown): Application[] {
  return adminRecords(data, "applications", "sellerApplications").map((record, index) => {
    const app = isJsonRecord(record.application) ? record.application : record;
    const user = isJsonRecord(record.user) ? record.user : isJsonRecord(app.user) ? app.user : undefined;
    const id = adminText(adminFirst(app, "id", "_id", "applicationId"));
    const storeName = adminText(adminFirst(app, "storeName", "name"));
    const contactEmail = adminText(adminFirst(app, "contactEmail", "email")) ??
      adminText(user ? adminFirst(user, "email") : undefined);
    if (!id || !storeName || !contactEmail) {
      throw new Error(`The API returned an incomplete seller application (${index + 1}).`);
    }
    return {
      id,
      storeName,
      contactEmail,
      sellerName: adminText(adminFirst(app, "sellerName", "applicantName")) ??
        adminText(user ? adminFirst(user, "name", "displayName") : undefined) ??
        contactEmail,
      email: adminText(user ? adminFirst(user, "email") : undefined) ?? contactEmail,
      contactPhone: adminText(adminFirst(app, "contactPhone", "phone")) ?? "—",
      storeDescription: adminText(adminFirst(app, "storeDescription", "description")) ?? "",
      portfolioLink: adminText(adminFirst(app, "portfolioLink", "portfolio")) ?? "",
      experienceNote: adminText(adminFirst(app, "experienceNote", "experience")) ?? "",
      status: adminText(adminFirst(app, "status", "applicationStatus")) ?? "pending",
      adminNote: adminText(adminFirst(app, "adminNote", "reviewNote", "rejectionReason")),
      createdAt: adminText(adminFirst(app, "createdAt", "submittedAt")),
    };
  });
}

function ApplicationDetails({ application, onClose, onApprove, onReject }: {
  application: Application;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close application details" />
      <section role="dialog" aria-modal="true" aria-labelledby="seller-application-title" className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><p className="section-eyebrow">Seller application</p><h2 id="seller-application-title" className="font-[family-name:var(--font-heading)] text-2xl font-semibold">{application.storeName}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close application details" className="h-10 w-10 rounded-full text-xl hover:bg-[var(--surface-muted)]">×</button>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-[var(--ink-soft)]">Applicant</dt><dd className="mt-1 text-sm font-medium">{application.sellerName}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Account email</dt><dd className="mt-1 break-all text-sm font-medium">{application.email}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Contact email</dt><dd className="mt-1 break-all text-sm font-medium">{application.contactEmail}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Contact phone</dt><dd className="mt-1 text-sm font-medium">{application.contactPhone}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Submitted</dt><dd className="mt-1 text-sm font-medium">{formatAdminDate(application.createdAt ?? "")}</dd></div>
          <div><dt className="text-xs text-[var(--ink-soft)]">Status</dt><dd className="mt-1 text-sm font-medium capitalize">{application.status}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Store description</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{application.storeDescription || "—"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Experience</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{application.experienceNote || "—"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Portfolio</dt><dd className="mt-1 break-all text-sm"><a href={application.portfolioLink} target="_blank" rel="noreferrer" className="font-semibold text-[var(--primary)] hover:underline">{application.portfolioLink || "—"}</a></dd></div>
          {application.adminNote ? <div className="sm:col-span-2"><dt className="text-xs text-[var(--ink-soft)]">Admin note</dt><dd className="mt-1 whitespace-pre-line text-sm">{application.adminNote}</dd></div> : null}
        </dl>
        {application.status.toLowerCase() === "pending" ? <div className="mt-6 flex gap-3">
          <button type="button" onClick={onApprove} className="pm-button pm-button-primary">Approve</button>
          <button type="button" onClick={onReject} className="pm-button bg-red-700 text-white hover:bg-red-800">Reject</button>
        </div> : null}
      </section>
    </div>
  );
}

function RejectReasonDialog({ onClose, onSubmit, busy }: {
  onClose: () => void;
  onSubmit: (reason: string) => void;
  busy: boolean;
}) {
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Close rejection form" />
      <form role="dialog" aria-modal="true" aria-labelledby="seller-rejection-title" onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) {
          toast.error("Enter a reason for rejecting this application.");
          return;
        }
        onSubmit(reason.trim());
      }} className="relative z-10 w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
        <div><p className="section-eyebrow">Application decision</p><h2 id="seller-rejection-title" className="font-[family-name:var(--font-heading)] text-xl font-semibold">Reject application</h2></div>
        <label className="block text-sm font-semibold">Reason (required)<textarea required minLength={1} rows={5} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--line)] p-3" /></label>
        <div className="flex gap-2"><button type="submit" disabled={busy || !reason.trim()} className="pm-button bg-red-700 text-white hover:bg-red-800">{busy ? "Saving…" : "Reject application"}</button><button type="button" disabled={busy} onClick={onClose} className="pm-button pm-button-outline">Cancel</button></div>
      </form>
    </div>
  );
}

export function AdminSellerApplications() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<Application | null>(null);
  const [rejecting, setRejecting] = useState<Application | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => adminQuery(page, { status }), [page, status]);
  const requestKey = `${query}:${retry}`;
  const [result, setResult] = useState<{ key: string; applications: Application[]; pagination: AdminPagination; error?: string } | null>(null);
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    apiFetch<unknown>(`/api/admin/seller-applications?${query}`)
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const applications = applicationsFrom(response.data);
        if (!isJsonRecord(response.data)) throw new Error("The API returned an unexpected applications response.");
        const pagination = adminPagination(response.data.pagination, page);
        if (active) setResult({ key: requestKey, applications, pagination });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load seller applications.";
        if (active) {
          setResult({ key: requestKey, applications: [], pagination: { page, totalPages: 1, hasNextPage: false, hasPreviousPage: false }, error: message });
          toast.error(message);
        }
      });
    return () => { active = false; };
  }, [page, query, requestKey]);

  const applications = loading ? [] : result?.applications ?? [];
  const pagination = loading ? undefined : result?.pagination;
  const error = loading ? undefined : result?.error;

  async function decide(application: Application, values: { status: string; adminNote?: string }) {
    setBusy(true);
    try {
      const response = await apiFetch<unknown>(`/api/admin/seller-applications/${encodeURIComponent(application.id)}`, {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      if (!response.success) throw new Error(response.message);
      toast.success(values.status === "approved" ? "Seller application approved." : "Seller application rejected.");
      setSelected(null);
      setRejecting(null);
      setRetry((value) => value + 1);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Unable to update this application.");
    } finally {
      setBusy(false);
    }
  }

  function approve(application: Application) {
    if (!window.confirm(`Approve ${application.storeName} as a seller?`)) return;
    void decide(application, { status: "approved" });
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">Review seller applications and record clear approval or rejection decisions.</p>
        <label className="text-xs font-semibold text-[var(--ink-soft)]">Application status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1.5 min-h-11 rounded-xl border border-[var(--line)] bg-white px-3 text-sm text-[var(--foreground)]"><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
      </div>
      {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-3 font-semibold underline">Try again</button></div> : null}
      {loading ? <div role="status" aria-label="Loading seller applications" className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-[var(--surface-muted)]" />)}</div> : null}
      {!loading && !error && applications.length === 0 ? <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-5 py-12 text-center text-sm text-[var(--ink-soft)]">No applications match this status.</p> : null}
      {!loading && applications.length > 0 ? <>
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-soft)]"><tr><th className="px-4 py-4">Store</th><th className="px-4 py-4">Applicant</th><th className="px-4 py-4">Submitted</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Actions</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{applications.map((application) => <tr key={application.id}>
              <td className="px-4 py-4 font-semibold">{application.storeName}</td>
              <td className="px-4 py-4"><span className="block">{application.sellerName}</span><span className="text-xs text-[var(--ink-soft)]">{application.contactEmail}</span></td>
              <td className="whitespace-nowrap px-4 py-4">{formatAdminDate(application.createdAt ?? "")}</td>
              <td className="px-4 py-4 capitalize">{application.status}</td>
              <td className="px-4 py-4"><div className="flex gap-3 whitespace-nowrap"><button type="button" onClick={() => setSelected(application)} className="font-semibold text-[var(--primary)] hover:underline">Details</button>{application.status.toLowerCase() === "pending" ? <><button type="button" disabled={busy} onClick={() => approve(application)} className="font-semibold text-emerald-800 hover:underline">Approve</button><button type="button" disabled={busy} onClick={() => setRejecting(application)} className="font-semibold text-red-700 hover:underline">Reject</button></> : null}</div></td>
            </tr>)}</tbody>
          </table>
        </div>
        {pagination ? <nav aria-label="Seller application pages" className="flex items-center justify-center gap-3">
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasPreviousPage} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span aria-live="polite" className="text-sm text-[var(--ink-soft)]">Page {pagination.page} of {pagination.totalPages}</span>
          <button type="button" className="pm-button pm-button-outline" disabled={!pagination.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav> : null}
      </> : null}
      {selected ? <ApplicationDetails application={selected} onClose={() => setSelected(null)} onApprove={() => approve(selected)} onReject={() => { setRejecting(selected); setSelected(null); }} /> : null}
      {rejecting ? <RejectReasonDialog busy={busy} onClose={() => setRejecting(null)} onSubmit={(reason) => void decide(rejecting, { status: "rejected", adminNote: reason })} /> : null}
    </section>
  );
}
