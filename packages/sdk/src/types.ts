/** Shapes returned by the contracts after `scValToNative`. Field names match the Rust structs. */

export interface CreditLine {
  limit: bigint;
  drawn: bigint;
  principal: bigint;
  interest: bigint;
  interest_bps: number;
  expires_at: bigint;
}

/** Lifetime history of one farmer, across seasons. */
export interface CreditRecord {
  lines_opened: number;
  /** Times the debt was brought back to zero by repayment. */
  debts_cleared: number;
  defaults: number;
  borrowed: bigint;
  repaid: bigint;
  written_off: bigint;
}

/** Caps on lending. Zero means no cap. */
export interface Limits {
  /** Largest credit line one farmer can get. */
  max_line: bigint;
  /** Most one dealer can receive in 30 days. */
  max_dealer_window: bigint;
}

/** What a dealer has received in its current 30-day window. */
export interface DealerWindow {
  start: bigint;
  spent: bigint;
}

/** Who and what limits the co-op admin (contracts v0.4.0). */
export interface LendingControls {
  /** Confirms new dealers and looser caps. Null means nobody does. */
  guardian: string | null;
  limits: Limits;
  /** Looser caps waiting for the guardian. */
  pendingLimits: Limits | null;
}

/** The co-op's own money that pays for losses first (contracts v0.4.0). */
export interface Reserve {
  amount: bigint;
  /** Smallest reserve allowed for new lending, in basis points of what is lent. */
  minBps: number;
}

export type LotStatus = "Open" | "Paid" | "Settled" | "Cancelled";

export interface Lot {
  id: bigint;
  buyer: string;
  crop: string;
  /** Coop levy fixed when the lot was opened. */
  levy_bps: number;
  price_per_kg: bigint;
  total_kg: bigint;
  status: LotStatus;
  cursor: number;
  levy_total: bigint;
}

export interface Delivery {
  farmer: string;
  kg: bigint;
}

export interface PoolStats {
  totalAssets: bigint;
  liquid: bigint;
  outstanding: bigint;
  totalShares: bigint;
  /** Value of one share in base units ×10^7, i.e. 1.0 = 10_000_000n. */
  sharePrice: bigint;
}

/** The pool's withdrawal queue (contracts v0.3.0). Ids in `head <= id < tail` may be waiting. */
export interface WithdrawalQueue {
  head: bigint;
  tail: bigint;
  shares: bigint;
}

export interface WithdrawalTicket {
  id: bigint;
  funder: string;
  /** Shares still waiting. Their value moves with the pool until they are paid. */
  shares: bigint;
}

/** Raw lot as decoded: unit enum variants arrive as a one-element array, e.g. ["Open"]. */
export interface RawLot extends Omit<Lot, "status"> {
  status: [LotStatus] | LotStatus;
}

export function normalizeLot(raw: RawLot): Lot {
  const status = Array.isArray(raw.status) ? raw.status[0] : raw.status;
  return { ...raw, status };
}

/** What the farmer still owes, and what is left to spend. */
export function creditSummary(line: CreditLine): { debt: bigint; available: bigint } {
  return { debt: line.principal + line.interest, available: line.limit - line.drawn };
}
