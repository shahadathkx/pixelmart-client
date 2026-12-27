import { RoleGuard } from "@/components/auth-guard";
import { BuyerProfile } from "@/components/buyer-profile";

export default function BuyerProfilePage() {
  return (
    <RoleGuard roles={["buyer"]}>
      <BuyerProfile />
    </RoleGuard>
  );
}
