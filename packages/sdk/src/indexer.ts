/** Typed client for the tillcredit-indexer REST API. Amounts arrive as decimal strings. */

export interface IndexerHealth {
  ok: boolean;
  last_ledger: number;
  lag_seconds: number;
  /** Ledgers the indexer could not read. Above zero, history may be incomplete. */
  skipped_ledgers: number;
  /** Last comparison of the index with the contracts. Absent on older indexers. */
  reconciliation?: { checked_at: string; checks: number; mismatches: number } | null;
}

export interface IndexerStats {
  farmers: number;
  dealers: number;
  funders: number;
  redeemed_total: string;
  repaid_total: string;
  lots_settled: number;
  paid_to_farmers: string;
  levy_total: string;
}

/** Money that moved on one UTC day, in base units. */
export interface DailyStats {
  /** YYYY-MM-DD */
  day: string;
  redeemed: string;
  repaid: string;
  paid_to_farmers: string;
  levy: string;
}

export interface ActivityEvent {
  id: string;
  name: string;
  contract_id: string;
  ledger: number;
  closed_at: string;
  tx_hash: string;
  topics: unknown[];
  data: Record<string, unknown> | null;
}

export interface Redemption {
  event_id: string;
  farmer: string;
  dealer: string;
  amount: string;
  fee: string;
  invoice: string;
  tx_hash: string;
  at: string;
}

export interface Payout {
  event_id: string;
  lot_id: number;
  farmer: string;
  gross: string;
  levy: string;
  repaid: string;
  paid: string;
  tx_hash: string;
  at: string;
}

export interface IndexedCreditLine {
  farmer: string;
  credit_limit: string;
  interest_bps: number;
  expires_at: string;
  opened_at: string;
  drawn: string;
  principal_repaid: string;
  interest_repaid: string;
  fees: string;
  written_off: string;
  /** Absent on older indexers, like `late_repayments`. */
  due_at?: string;
  late_repayments?: number;
}

export interface DirectRepayment {
  event_id: string;
  farmer: string;
  payer: string;
  amount: string;
  tx_hash: string;
  at: string;
}

export interface FarmerHistory {
  credit_line: IndexedCreditLine | null;
  redemptions: Redemption[];
  payouts: Payout[];
  repayments: DirectRepayment[];
  /** Money waiting in the settlement contract for this farmer. */
  held: string;
}

export interface DealerSummary {
  address: string;
  approved: boolean;
  /** Waiting for the guardian. Absent on older indexers. */
  pending?: boolean;
  redeemed_total: string;
  redemptions: number;
}

export interface IndexedLot {
  id: number;
  buyer: string;
  crop: string;
  price_per_kg: string;
  total_kg: string;
  status: "open" | "paid" | "settled" | "cancelled";
  paid_total: string;
  levy_total: string;
  created_at: string;
  updated_at: string;
}

export interface LotDetail {
  lot: IndexedLot;
  deliveries: { farmer: string; kg: string; signed_kg?: string | null }[];
  payouts: Payout[];
}

export interface FunderSummary {
  address: string;
  /** Includes the queued ones. */
  shares: string;
  /** Shares waiting in the withdrawal queue. Absent on older indexers. */
  queued?: string;
  deposited: string;
  withdrawn: string;
}

export interface OnboardResult {
  address: string;
  minted: string;
  credit_limit: string;
  payment_tx: string;
  credit_tx: string;
}

export class IndexerError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "IndexerError";
  }
}

export class IndexerClient {
  constructor(private readonly baseUrl: string) {}

  private async req<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const err = (body as { error?: { code?: string; message?: string } } | null)?.error;
      throw new IndexerError(res.status, err?.code ?? "http_error", err?.message ?? res.statusText);
    }
    return body as T;
  }

  health(): Promise<IndexerHealth> {
    return this.req("/v1/health");
  }
  stats(): Promise<IndexerStats> {
    return this.req("/v1/stats");
  }
  /** One entry per UTC day, oldest first, quiet days included. Default: the last 30 days. At most 366. */
  daily(range: { from?: string; to?: string } = {}): Promise<DailyStats[]> {
    const q = new URLSearchParams();
    if (range.from) q.set("from", range.from);
    if (range.to) q.set("to", range.to);
    const qs = q.toString();
    return this.req(`/v1/stats/daily${qs ? `?${qs}` : ""}`);
  }
  activity(limit = 20): Promise<ActivityEvent[]> {
    return this.req(`/v1/activity?limit=${limit}`);
  }
  farmer(address: string): Promise<FarmerHistory> {
    return this.req(`/v1/farmers/${encodeURIComponent(address)}`);
  }
  dealers(): Promise<DealerSummary[]> {
    return this.req("/v1/dealers");
  }
  dealerRedemptions(address: string): Promise<Redemption[]> {
    return this.req(`/v1/dealers/${encodeURIComponent(address)}/redemptions`);
  }
  funder(address: string): Promise<FunderSummary> {
    return this.req(`/v1/funders/${encodeURIComponent(address)}`);
  }
  lots(filter: { buyer?: string; status?: IndexedLot["status"] } = {}): Promise<IndexedLot[]> {
    const q = new URLSearchParams();
    if (filter.buyer) q.set("buyer", filter.buyer);
    if (filter.status) q.set("status", filter.status);
    const qs = q.toString();
    return this.req(`/v1/lots${qs ? `?${qs}` : ""}`);
  }
  lot(id: number | bigint): Promise<LotDetail> {
    return this.req(`/v1/lots/${id.toString()}`);
  }
  /** Testnet only: fund an address with demo TUSDC and open a demo credit line. */
  onboard(address: string): Promise<OnboardResult> {
    return this.req("/v1/demo/onboard", { method: "POST", body: JSON.stringify({ address }) });
  }
}
