import { RoleGuard } from "@/components/auth-guard";
import { AdminSellerApplications } from "@/components/admin-seller-applications";

export default function AdminSellerApplicationsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminSellerApplications />
    </RoleGuard>
  );
}
