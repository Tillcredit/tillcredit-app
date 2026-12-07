"use client";

import type { ReactNode } from "react";
import { useWallet } from "@/lib/wallet";
import { short } from "./Address";

export function WalletButton(): ReactNode {
  const w = useWallet();
  if (w.address) {
    return (
      <div className="flex items-center gap-2 text-sm">
        {w.wrongNetwork && <span className="rounded bg-red-100 px-2 py-1 text-red-800">Switch Freighter to Testnet</span>}
        <span className="rounded bg-soil/10 px-2 py-1 font-mono">{short(w.address)}</span>
        <button className="text-ink/60 underline" onClick={w.disconnect}>
          Disconnect
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-end">
      <button
        className="rounded-md bg-soil px-3 py-1.5 text-sm font-medium text-white hover:bg-soil-dark disabled:opacity-50"
        onClick={() => void w.connect()}
        disabled={w.connecting}
      >
        {w.connecting ? "Connecting…" : "Connect Freighter"}
      </button>
      {w.error && <span className="mt-1 max-w-xs text-right text-xs text-red-700">{w.error}</span>}
    </div>
  );
}
