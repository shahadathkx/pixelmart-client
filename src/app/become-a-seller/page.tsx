import type { Metadata } from "next";
import { SellerApplicationPage } from "@/components/seller-application-page";

export const metadata: Metadata = {
  title: "Become a seller",
  description: "Apply to open your shop on PixelMart.",
};

export default function BecomeASellerRoute() {
  return <SellerApplicationPage />;
}
