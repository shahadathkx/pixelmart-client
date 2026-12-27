import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerSales } from "@/components/seller-sales";

export default function SellerSalesPage() {
  return (
    <SellerDashboardGuard>
      <SellerSales />
    </SellerDashboardGuard>
  );
}
