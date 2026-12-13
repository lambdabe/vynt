import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { WalletProvider } from "@/components/wallet-provider";
import { QueryProvider } from "@/components/query-provider";
import { TopNav } from "@/components/layout/top-nav";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "VYNT — Your crypto. Your real-world value.",
  description: "Understand what your Solana wallet is actually worth, what you can convert, and what you can spend.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased">
        <QueryProvider><WalletProvider>
          <TopNav />
          <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6">{children}</main>
        </WalletProvider></QueryProvider>
      </body>
    </html>
  );
}
