import type { Metadata } from "next";
import { PaymentResultNotice } from "@/components/payment-result-notice";

export const metadata: Metadata = {
  title: "Payment failed",
};

export default function PaymentFailedRoute() {
  return <PaymentResultNotice status="failed" />;
}
