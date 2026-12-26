"use client";

import { payoutRowsFromChain, payoutsCsv, type Delivery, type Lot, type Payout, type PayoutRow } from "@tillcredit/sdk";
import type { ReactNode } from "react";

/** Downloads a settled lot's split for the co-op's books. */
export function PayoutsCsvButton({
  lot,
  deliveries,
  payouts,
}: {
  lot: Lot;
  deliveries: Delivery[];
  /** From the indexer, or null when it is unreachable. */
  payouts: Payout[] | null;
}): ReactNode {
  if (lot.status !== "Settled" || deliveries.length === 0) return null;
  // An indexer that is still catching up must not produce a file with farmers missing.
  const complete = payouts !== null && payouts.length === deliveries.length;
  const kg = new Map(deliveries.map((d) => [d.farmer, d.kg]));
  const rows: PayoutRow[] = complete
    ? payouts.map((p) => ({
        farmer: p.farmer,
        kg: kg.get(p.farmer) ?? 0n,
        gross: BigInt(p.gross),
        levy: BigInt(p.levy),
        repaid: BigInt(p.repaid),
        paid: BigInt(p.paid),
        txHash: p.tx_hash,
      }))
    : payoutRowsFromChain(lot, deliveries);

  const download = (): void => {
    const url = URL.createObjectURL(new Blob([payoutsCsv(rows)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `tillcredit-lot-${lot.id.toString()}-${lot.crop}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="rounded-md border border-soil px-3 py-1.5 text-sm text-soil hover:bg-soil/10" onClick={download}>
        Download CSV
      </button>
      {!complete && (
        <span className="text-xs text-ink/70">
          History is not available right now, so the repaid and paid columns will be empty.
        </span>
      )}
    </div>
  );
}
