import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { PausedBanner } from "@/components/PausedBanner";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "TillCredit — farm-input credit repaid from the harvest",
  description:
    "Funders pool stablecoin, farmers spend credit only at approved agro-dealers, and the harvest sale repays the pool first. Built on Stellar.",
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Providers>
          <Header />
          <PausedBanner />
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
          <footer className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-sm text-ink/60">
            Testnet only. Contracts are unaudited. TUSDC is a test token with no value.{" "}
            <a className="underline" href="https://github.com/Tillcredit">
              Source on GitHub
            </a>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
