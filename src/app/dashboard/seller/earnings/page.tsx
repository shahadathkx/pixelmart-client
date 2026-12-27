import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerEarnings } from "@/components/seller-earnings";

export default function SellerEarningsPage() {
  return (
    <SellerDashboardGuard>
      <SellerEarnings />
    </SellerDashboardGuard>
  );
}
