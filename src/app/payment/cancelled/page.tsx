import type { Metadata } from "next";
import { PaymentResultNotice } from "@/components/payment-result-notice";

export const metadata: Metadata = {
  title: "Payment cancelled",
};

export default function PaymentCancelledRoute() {
  return <PaymentResultNotice status="cancelled" />;
}
