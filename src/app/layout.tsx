import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "UAE Reddit Today — Classifieds",
  description: "Today's buy & sell listings across UAE Reddit communities, split by item and updated live.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-white text-[#111110] selection:bg-[#111110] selection:text-white">
        {children}
      </body>
    </html>
  );
}
