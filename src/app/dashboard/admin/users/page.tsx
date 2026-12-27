import { RoleGuard } from "@/components/auth-guard";
import { AdminUsers } from "@/components/admin-users";

export default function AdminUsersPage() {
  return (
    <RoleGuard roles={["admin"]}>
      <AdminUsers />
    </RoleGuard>
  );
}
