import { MAX_BATCH, settlementProgress, type Lot } from "@tillcredit/sdk";
import type { ReactNode } from "react";

/** How many farmers of a paid lot have been paid. Reads only the contract, not the indexer. */
export function SettlementProgress({ lot, farmers }: { lot: Lot; farmers: number }): ReactNode {
  const p = settlementProgress(lot, farmers, MAX_BATCH);
  if (!p || p.total === 0) return null;
  const left = p.batchesLeft === 0 ? "all done" : `${p.batchesLeft} batch${p.batchesLeft === 1 ? "" : "es"} left`;
  const label = `${p.paid} of ${p.total} farmer${p.total === 1 ? "" : "s"} paid · ${left}`;
  return (
    <div className="flex flex-col gap-1">
      <div
        role="progressbar"
        aria-label="Farmers paid"
        aria-valuemin={0}
        aria-valuemax={p.total}
        aria-valuenow={p.paid}
        aria-valuetext={label}
        className="h-2 overflow-hidden rounded-full bg-soil/15"
      >
        <div className="h-full bg-soil" style={{ width: `${(p.paid / p.total) * 100}%` }} />
      </div>
      <p className="text-sm text-ink/70">{label}</p>
    </div>
  );
}
