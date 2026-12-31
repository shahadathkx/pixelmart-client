"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { isJsonRecord } from "@/lib/commerce-data";
import { adminFirst, adminNumber, adminRecords, adminText, formatAdminMoney } from "@/lib/admin-data";

type Point = { label: string; value: number };
type CategoryPoint = { name: string; value: number };
type Overview = {
  currency: string;
  stats: { label: string; value: string }[];
  revenue: Point[];
  registrations: Point[];
  categories: CategoryPoint[];
};

function pointsFrom(data: unknown, amountKeys: string[]): Point[] {
  if (data === undefined || data === null) return [];
  return adminRecords(data).map((record, index) => {
    const value = adminNumber(adminFirst(record, ...amountKeys));
    if (value === undefined) throw new Error(`The API returned invalid chart data (${index + 1}).`);
    return {
      label: adminText(adminFirst(record, "month", "period", "label", "date")) ?? `Month ${index + 1}`,
      value,
    };
  });
}

function overviewFrom(data: unknown): Overview {
  if (!isJsonRecord(data)) throw new Error("The API returned an unexpected admin overview response.");
  const stats = isJsonRecord(data.stats) ? data.stats : data;
  const currency = adminText(adminFirst(stats, "currency", "currencyCode")) ?? "USD";
  const statDefinitions = [
    { label: "Total users", keys: ["totalUsers", "usersCount", "userCount"] },
    { label: "Active sellers", keys: ["totalSellers", "sellersCount", "sellerCount"] },
    { label: "Products", keys: ["totalProducts", "productsCount", "productCount"] },
    { label: "Orders", keys: ["totalOrders", "ordersCount", "orderCount"] },
    { label: "Gross revenue", keys: ["grossRevenue", "totalRevenue", "revenue"] },
  ];
  const statCards = statDefinitions.map(({ label, keys }) => {
    const value = adminNumber(adminFirst(stats, ...keys));
    return {
      label,
      value: value === undefined
        ? "—"
        : label === "Gross revenue"
          ? formatAdminMoney(value, currency)
          : new Intl.NumberFormat().format(value),
    };
  });
  const categoryData = adminFirst(stats, "categoryDistribution", "categoriesByProductCount", "productsByCategory");
  const categories = categoryData === undefined ? [] : adminRecords(categoryData, "categories").map((record, index) => {
    const name = adminText(adminFirst(record, "name", "category", "label"));
    const value = adminNumber(adminFirst(record, "count", "productsCount", "value", "total"));
    if (!name || value === undefined) throw new Error(`The API returned invalid category data (${index + 1}).`);
    return { name, value };
  });

  return {
    currency,
    stats: statCards,
    revenue: pointsFrom(adminFirst(stats, "monthlyRevenue", "revenueByMonth", "monthlyGrossRevenue"), ["revenue", "grossRevenue", "amount", "total"]),
    registrations: pointsFrom(adminFirst(stats, "monthlyRegistrations", "registrationsByMonth", "userRegistrations"), ["registrations", "users", "count", "total"]),
    categories,
  };
}

const colors = ["#6d28d9", "#0891b2", "#16a34a", "#ea580c", "#db2777", "#475569", "#ca8a04"];

export function AdminOverview() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ data?: Overview; error?: string } | null>(null);

  function retry() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    apiFetch<unknown>("/api/admin/stats")
      .then((response) => {
        if (!response.success) throw new Error(response.message);
        const data = overviewFrom(response.data);
        if (active) setResult({ data });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Unable to load the admin overview.";
        if (active) {
          setResult({ error: message });
        }
      });
    return () => { active = false; };
  }, [attempt]);

  if (!result) return <div role="status" aria-label="Loading admin overview" className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[0, 1, 2, 3, 4].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div>
    <div className="grid gap-5 lg:grid-cols-2">{[0, 1].map((item) => <div key={item} className="h-80 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}</div>
  </div>;
  if (result.error || !result.data) return (
    <div className="space-y-5">
      <div aria-label="Admin statistics unavailable" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />)}
      </div>
      <div role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
        <p>{result.error ?? "Unable to load the admin overview."}</p>
        <button type="button" className="pm-button pm-button-outline mt-4" onClick={retry}>
          Retry
        </button>
      </div>
    </div>
  );

  const { data } = result;
  return (
    <div className="space-y-6">
      <section aria-label="Marketplace statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {data.stats.map((stat) => <article key={stat.label} className="rounded-2xl border border-[var(--line)] bg-white p-5">
          <p className="text-sm text-[var(--ink-soft)]">{stat.label}</p>
          <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-semibold">{stat.value}</p>
        </article>)}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Monthly revenue</h2>
          {data.revenue.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.revenue} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(value: number) => formatAdminMoney(value, data.currency)} width={86} />
                <Tooltip formatter={(value) => [formatAdminMoney(Number(value), data.currency), "Revenue"]} />
                <Line type="monotone" dataKey="value" stroke="#6d28d9" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div> : <p className="mt-8 rounded-xl bg-[var(--surface-muted)] p-8 text-center text-sm text-[var(--ink-soft)]">No revenue data available.</p>}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
          <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Registrations</h2>
          {data.registrations.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.registrations} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#0891b2" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div> : <p className="mt-8 rounded-xl bg-[var(--surface-muted)] p-8 text-center text-sm text-[var(--ink-soft)]">No registration data available.</p>}
        </section>
      </div>

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <h2 className="font-[family-name:var(--font-heading)] text-lg font-semibold">Product category distribution</h2>
        {data.categories.length ? <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.categories} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={112} label>
                {data.categories.map((category, index) => <Cell key={`${category.name}:${index}`} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div> : <p className="mt-8 rounded-xl bg-[var(--surface-muted)] p-8 text-center text-sm text-[var(--ink-soft)]">No category distribution available.</p>}
      </section>
    </div>
  );
}
