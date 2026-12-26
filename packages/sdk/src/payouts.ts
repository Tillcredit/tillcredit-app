import type { Delivery, Lot } from "./types";
import { applyBps, DECIMALS } from "./units";

/** How far a paid lot has got. `null` while there is nothing to settle. */
export function settlementProgress(
  lot: Pick<Lot, "status" | "cursor">,
  farmers: number,
  batch: number,
): { paid: number; total: number; batchesLeft: number } | null {
  if (lot.status !== "Paid" && lot.status !== "Settled") return null;
  const paid = lot.status === "Settled" ? farmers : Math.min(lot.cursor, farmers);
  return { paid, total: farmers, batchesLeft: Math.ceil((farmers - paid) / batch) };
}

export interface PayoutRow {
  farmer: string;
  kg: bigint;
  gross: bigint;
  levy: bigint;
  /** Known only from the indexer: the contract does not keep each farmer's split. */
  repaid?: bigint;
  paid?: bigint;
  txHash?: string;
}

/** Rows from what the contract stores, used when the indexer cannot be reached. */
export function payoutRowsFromChain(
  lot: Pick<Lot, "price_per_kg" | "levy_bps">,
  deliveries: readonly Delivery[],
): PayoutRow[] {
  return deliveries.map((d) => {
    const gross = d.kg * lot.price_per_kg;
    return { farmer: d.farmer, kg: d.kg, gross, levy: applyBps(gross, lot.levy_bps) };
  });
}

/** Plain decimal with all 7 places and no thousands separator, so spreadsheets read it as a number. */
function plain(units: bigint): string {
  const s = units.toString().padStart(DECIMALS + 1, "0");
  return `${s.slice(0, -DECIMALS)}.${s.slice(-DECIMALS)}`;
}

/**
 * Payouts of one lot as CSV (RFC 4180). A value the chain cannot tell is left empty, never 0.
 * Every cell is an address, a hash or a number, so no cell can start a spreadsheet formula.
 */
export function payoutsCsv(rows: readonly PayoutRow[]): string {
  const opt = (v: bigint | undefined): string => (v === undefined ? "" : plain(v));
  const lines = rows.map((r) =>
    [r.farmer, r.kg.toString(), plain(r.gross), plain(r.levy), opt(r.repaid), opt(r.paid), r.txHash ?? ""].join(","),
  );
  return ["farmer,kg,gross,levy,repaid_to_pool,paid_to_farmer,transaction", ...lines].join("\r\n") + "\r\n";
}
