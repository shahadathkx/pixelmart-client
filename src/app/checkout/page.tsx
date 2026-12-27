import type { Metadata } from "next";
import { CheckoutPage } from "@/components/checkout-page";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutRoute({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string | string[] }>;
}) {
  const { productId } = await searchParams;
  return (
    <CheckoutPage
      productId={Array.isArray(productId) ? productId[0] : productId}
    />
  );
}
