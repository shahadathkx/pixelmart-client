import { RoleGuard } from "@/components/auth-guard";
import { BuyerPurchases } from "@/components/buyer-purchases";

export default function BuyerPurchasesPage() {
  return (
    <RoleGuard roles={["buyer"]}>
      <BuyerPurchases />
    </RoleGuard>
  );
}
