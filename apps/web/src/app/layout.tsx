import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TillCredit — farm-input credit repaid from the harvest",
  description:
    "Funders pool stablecoin, farmers spend credit only at approved agro-dealers, and the harvest sale repays the pool first. Built on Stellar.",
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
