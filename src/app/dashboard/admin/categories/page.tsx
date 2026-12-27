import { RoleGuard } from "@/components/auth-guard";
import { AdminCategories } from "@/components/admin-categories";

export default function AdminCategoriesPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminCategories />
    </RoleGuard>
  );
}
