import { RoleGuard } from "@/components/auth-guard";
import { AdminOrders } from "@/components/admin-orders";

export default function AdminOrdersPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminOrders />
    </RoleGuard>
  );
}
