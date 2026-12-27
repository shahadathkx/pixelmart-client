import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerProductForm } from "@/components/seller-product-form";

export default function AddSellerProductPage() {
  return (
    <SellerDashboardGuard>
      <SellerProductForm />
    </SellerDashboardGuard>
  );
}
