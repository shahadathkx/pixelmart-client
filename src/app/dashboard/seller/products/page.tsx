import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerProducts } from "@/components/seller-products";

export default function SellerProductsPage() {
  return (
    <SellerDashboardGuard>
      <SellerProducts />
    </SellerDashboardGuard>
  );
}
