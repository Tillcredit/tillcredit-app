"use client";

import type { ReactNode } from "react";
import { useWallet, WRONG_NETWORK } from "@/lib/wallet";

/** Site-wide notice while the wallet is on another network. Transaction buttons are off until then. */
export function NetworkBanner(): ReactNode {
  const { address, wrongNetwork } = useWallet();
  if (!address || !wrongNetwork) return null;
  return (
    <div role="alert" className="bg-red-100 px-4 py-2 text-center text-sm text-red-900">
      {WRONG_NETWORK}
    </div>
  );
}
