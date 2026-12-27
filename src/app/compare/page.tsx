import type { Metadata } from "next";
import { ComparePage } from "@/components/compare-page";

export const metadata: Metadata = {
  title: "Compare products",
};

export default function CompareRoute() {
  return <ComparePage />;
}
