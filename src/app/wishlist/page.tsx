import type { Metadata } from "next";
import { WishlistPage } from "@/components/wishlist-page";

export const metadata: Metadata = {
  title: "Your wishlist",
};

export default function WishlistRoute() {
  return <WishlistPage />;
}
