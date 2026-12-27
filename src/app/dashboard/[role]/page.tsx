import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoleGuard } from "@/components/auth-guard";
import { BuyerOverview } from "@/components/buyer-overview";
import { SellerOverview } from "@/components/seller-overview";
import { AdminOverview } from "@/components/admin-overview";
import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";

const dashboards = {
  buyer: {
    title: "Buyer dashboard",
    description: "Keep track of your purchases and discover your next favorite digital find.",
  },
  seller: {
    title: "Seller dashboard",
    description: "Manage your shop and share your latest work with the PixelMart community.",
  },
  admin: {
    title: "Admin dashboard",
    description: "Your PixelMart marketplace overview.",
  },
} as const;

type DashboardRole = keyof typeof dashboards;

export function generateStaticParams() {
  return Object.keys(dashboards).map((role) => ({ role }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role } = await params;
  const dashboard = dashboards[role as DashboardRole];
  if (!dashboard) return { title: "Dashboard" };
  return { title: dashboard.title };
}

export default async function DashboardRolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const dashboardRole = role as DashboardRole;
  const dashboard = dashboards[dashboardRole];
  if (!dashboard) notFound();
  const { title, description } = dashboard;

  const content = dashboardRole === "buyer" ? (
    <BuyerOverview />
  ) : dashboardRole === "seller" ? (
    <SellerOverview />
  ) : dashboardRole === "admin" ? (
    <AdminOverview />
  ) : (
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 py-16 sm:px-8 md:py-24">
        <p className="section-eyebrow">Your PixelMart space</p>
        <h1 className="section-title">{title}</h1>
        <p className="mt-5 max-w-xl leading-7 text-[var(--ink-soft)]">{description}</p>
      </section>
  );

  return dashboardRole === "seller" ? (
    <SellerDashboardGuard>{content}</SellerDashboardGuard>
  ) : (
    <RoleGuard roles={[dashboardRole]}>{content}</RoleGuard>
  );
}
