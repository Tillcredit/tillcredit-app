"use client";

import type { ReactNode } from "react";
import { Amount } from "@/components/Amount";
import { EmptyState } from "@/components/EmptyState";
import { LotTable } from "@/components/LotTable";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { TxButton } from "@/components/TxButton";
import { useBalance, useLots } from "@/lib/hooks";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

export default function BuyerPage(): ReactNode {
  const { address, signer } = useWallet();
  const lots = useLots();
  const balance = useBalance(address);
  const mine = lots.data?.filter((l) => l.buyer === address);
  const due = mine?.filter((l) => l.status === "Open" && l.total_kg > 0n);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Buyer</h1>
        <p className="text-ink/70">
          Pay for a cooperative&apos;s harvest lot in one transaction. The contract then repays each farmer&apos;s input
          credit and pays the farmers. You never handle individual farmer payments.
        </p>
      </div>
      <TrustlineGate />
      {!address ? (
        <EmptyState>Connect Freighter to see lots addressed to you.</EmptyState>
      ) : (
        <>
          <StatCard label={`Wallet ${TOKEN_CODE}`}>
            <Amount value={balance.data} />
          </StatCard>
          <Card title="Ready to pay">
            {!due ? (
              <p className="text-ink/60">Loading…</p>
            ) : due.length === 0 ? (
              <EmptyState>No open lots for you right now.</EmptyState>
            ) : (
              <ul className="divide-y divide-soil/10">
                {due.map((l) => {
                  const total = l.total_kg * l.price_per_kg;
                  return (
                    <li key={l.id.toString()} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <span>
                        Lot #{l.id.toString()} · <span className="capitalize">{l.crop}</span> · {l.total_kg.toLocaleString()} kg ·{" "}
                        <strong>
                          <Amount value={total} />
                        </strong>
                      </span>
                      {signer && (
                        <TxButton
                          label="Pay lot"
                          disabled={balance.data !== undefined && balance.data < total}
                          run={() => tc.settlement.payLot(signer, l.id, total)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Card title="All my lots">
            <LotTable lots={mine} empty="No lots have been opened for you." />
          </Card>
        </>
      )}
    </div>
  );
}
