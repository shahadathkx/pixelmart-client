import { RoleGuard } from "@/components/auth-guard";
import { AdminReviews } from "@/components/admin-reviews";

export default function AdminReviewsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminReviews />
    </RoleGuard>
  );
}
