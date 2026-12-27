import type { Metadata } from "next";
import { PaymentSuccess } from "@/components/payment-success";

export const metadata: Metadata = {
  title: "Payment status",
};

export default async function PaymentSuccessRoute({
  searchParams,
}: {
  searchParams: Promise<{
    session_id?: string | string[];
    sessionId?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const sessionId = params.session_id ?? params.sessionId;
  return (
    <PaymentSuccess
      sessionId={Array.isArray(sessionId) ? sessionId[0] : sessionId}
    />
  );
}
