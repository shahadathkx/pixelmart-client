import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { AppChrome } from "@/components/app-chrome";
import { Toaster } from "sonner";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "PixelMart — Digital goods, made by people",
    template: "%s | PixelMart",
  },
  description:
    "Discover thoughtful digital tools, creative assets, and resources from independent makers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<main className="flex flex-1 flex-col">{children}</main>}>
          <AppChrome>{children}</AppChrome>
        </Suspense>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
