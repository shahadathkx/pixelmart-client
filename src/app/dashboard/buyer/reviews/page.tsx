import { RoleGuard } from "@/components/auth-guard";
import { BuyerReviews } from "@/components/buyer-reviews";

export default function BuyerReviewsPage() {
  return (
    <RoleGuard roles={["buyer"]}>
      <BuyerReviews />
    </RoleGuard>
  );
}
