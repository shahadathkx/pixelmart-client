import { SellerDashboardGuard } from "@/components/seller-dashboard-guard";
import { SellerReviews } from "@/components/seller-reviews";

export default function SellerReviewsPage() {
  return (
    <SellerDashboardGuard>
      <SellerReviews />
    </SellerDashboardGuard>
  );
}
