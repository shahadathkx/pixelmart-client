import type { Metadata } from "next";
import { SellerProfile } from "@/components/seller-profile";

export const metadata: Metadata = {
  title: "Seller profile",
  description: "Explore a creator's approved digital products on PixelMart.",
};

export default async function SellerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SellerProfile sellerId={id} />;
}
