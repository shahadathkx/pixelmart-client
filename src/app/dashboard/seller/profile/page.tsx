import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerProfileSettings } from "@/components/seller-profile-settings";

export default function SellerProfilePage() {
  return (
    <SellerDashboardGuard>
      <SellerProfileSettings />
    </SellerDashboardGuard>
  );
}
