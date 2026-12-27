import { RoleGuard } from "@/components/auth-guard";
import { AdminProducts } from "@/components/admin-products";

export default function AdminProductsPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminProducts />
    </RoleGuard>
  );
}
