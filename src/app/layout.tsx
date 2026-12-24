import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlashMarket — Real-Time Flash-Sale Marketplace",
  description:
    "Belanja flash sale dengan stok real-time, checkout aman anti race condition, live order tracking, dan live chat admin.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-[#1D1D1F] selection:bg-orange-500/15 selection:text-orange-700">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
