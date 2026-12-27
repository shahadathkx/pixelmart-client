import type { Metadata } from "next";
import { AiAssistant } from "@/components/ai-assistant";

export const metadata: Metadata = {
  title: "AI product assistant",
  description: "Describe what you need and get product recommendations from PixelMart.",
};

export default function AiAssistantPage() {
  return <AiAssistant />;
}
