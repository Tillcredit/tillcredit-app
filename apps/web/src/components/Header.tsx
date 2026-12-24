import Link from "next/link";
import type { ReactNode } from "react";
import { WalletButton } from "./WalletButton";

const links = [
  { href: "/pool/", label: "Fund" },
  { href: "/farmer/", label: "Farmer" },
  { href: "/dealer/", label: "Dealer" },
  { href: "/coop/", label: "Cooperative" },
  { href: "/buyer/", label: "Buyer" },
  { href: "/record/", label: "Credit history" },
  { href: "/demo/", label: "Try it" },
];

export function Header(): ReactNode {
  return (
    <header className="border-b border-soil/15 bg-white/70 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-soil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo.svg`} alt="" width={28} height={28} />
          TillCredit
        </Link>
        <nav className="flex flex-1 flex-wrap gap-3 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded px-2 py-1 hover:bg-soil/10">
              {l.label}
            </Link>
          ))}
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}
