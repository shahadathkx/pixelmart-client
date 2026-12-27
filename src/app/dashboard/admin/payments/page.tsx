import { RoleGuard } from "@/components/auth-guard";
import { AdminPayments } from "@/components/admin-payments";

export default function AdminPaymentsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminPayments />
    </RoleGuard>
  );
}
