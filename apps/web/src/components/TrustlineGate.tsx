"use client";

import { addTrustline } from "@tillcredit/sdk";
import type { ReactNode } from "react";
import { useTrustline } from "@/lib/hooks";
import { config, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";
import { Notice } from "./EmptyState";
import { TxButton } from "./TxButton";

/** Classic accounts must trust the token before they can hold it. Shows a one-click fix. */
export function TrustlineGate(): ReactNode {
  const { address, signer } = useWallet();
  const t = useTrustline(address);
  if (!address || !signer || t.data !== false) return null;
  return (
    <Notice tone="warn">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>Your account cannot hold {TOKEN_CODE} yet. Add the trustline once (costs 0.5 XLM reserve).</span>
        <TxButton label={`Add ${TOKEN_CODE} trustline`} run={() => addTrustline(config, signer)} />
      </div>
    </Notice>
  );
}
