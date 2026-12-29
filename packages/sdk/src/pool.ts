import type { NetworkConfig } from "./config";
import { read, readSince, write, type Signer, type TxResult } from "./rpc";
import { addr, i128, u32, u64 } from "./scval";
import type { PoolStats, Reserve, WithdrawalQueue, WithdrawalTicket } from "./types";
import { UNIT } from "./units";

/** Queued withdrawals paid per call; matches MAX_QUEUE_BATCH in the contract. */
export const MAX_QUEUE_BATCH = 10;

/** Client for the credit-pool contract: funder deposits, withdrawals and pool totals. */
export class CreditPoolClient {
  constructor(private readonly cfg: NetworkConfig) {}

  private get id(): string {
    return this.cfg.contracts.creditPool;
  }

  private r<T>(method: string, args = [] as ReturnType<typeof addr>[]): Promise<T> {
    return read<T>(this.cfg, "creditPool", this.id, method, args);
  }

  totalAssets(): Promise<bigint> {
    return this.r("total_assets");
  }
  liquid(): Promise<bigint> {
    return this.r("liquid");
  }
  outstanding(): Promise<bigint> {
    return this.r("outstanding");
  }
  totalShares(): Promise<bigint> {
    return this.r("total_shares");
  }
  /** Funds that can be lent or withdrawn now, after what waiting funders are owed. */
  available(): Promise<bigint> {
    return readSince(this.r<bigint>("available"), () => this.liquid());
  }
  /** The withdrawal queue, or null on contracts older than v0.3.0. */
  withdrawalQueue(): Promise<WithdrawalQueue | null> {
    return readSince<WithdrawalQueue | null>(this.r("withdrawal_queue"), () => null);
  }
  /** The co-op's reserve, or null on contracts older than v0.4.0. */
  reserve(): Promise<Reserve | null> {
    const read = Promise.all([this.r<bigint>("reserve"), this.r<number>("min_reserve_bps")]);
    return readSince<Reserve | null>(read.then(([amount, minBps]) => ({ amount, minBps })), () => null);
  }
  /** Waiting withdrawals in the order they will be paid, at most `max` ids from the front. */
  async waiting(queue: WithdrawalQueue, max = 50): Promise<WithdrawalTicket[]> {
    const count = Math.min(Number(queue.tail - queue.head), max);
    const ids = Array.from({ length: count }, (_, i) => queue.head + BigInt(i));
    const found = await Promise.all(
      ids.map(async (id) => {
        const t = await this.r<Omit<WithdrawalTicket, "id"> | null | undefined>("withdrawal_ticket", [u64(id)]);
        return t ? { ...t, id } : null;
      }),
    );
    return found.filter((t) => t !== null);
  }
  /** Shares the funder can use. Shares waiting in the queue are not included. */
  sharesOf(funder: string): Promise<bigint> {
    return this.r("shares_of", [addr(funder)]);
  }

  /** True while the admin has paused deposits and lending. */
  paused(): Promise<boolean> {
    return this.r("paused");
  }

  async stats(): Promise<PoolStats> {
    const [totalAssets, liquid, outstanding, totalShares] = await Promise.all([
      this.totalAssets(),
      this.liquid(),
      this.outstanding(),
      this.totalShares(),
    ]);
    const sharePrice = totalShares === 0n ? UNIT : (totalAssets * UNIT) / totalShares;
    return { totalAssets, liquid, outstanding, totalShares, sharePrice };
  }

  /** Current value of `shares` in base units, floored like the contract. */
  async valueOf(shares: bigint): Promise<bigint> {
    const s = await this.stats();
    return s.totalShares === 0n ? 0n : (shares * s.totalAssets) / s.totalShares;
  }

  deposit(signer: Signer, amount: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, signer, "creditPool", this.id, "deposit", [addr(signer.address), i128(amount)]);
  }

  withdraw(signer: Signer, shares: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, signer, "creditPool", this.id, "withdraw", [addr(signer.address), i128(shares)]);
  }

  /** Wait in line for money that is lent out. Locks the shares; returns a ticket id. */
  requestWithdrawal(signer: Signer, shares: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, signer, "creditPool", this.id, "request_withdrawal", [addr(signer.address), i128(shares)]);
  }
  /** Leave the line and get the unpaid shares back. */
  cancelWithdrawal(signer: Signer, id: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, signer, "creditPool", this.id, "cancel_withdrawal", [u64(id)]);
  }
  /** Admin puts the co-op's own money behind its lending. Returns the new reserve. */
  addReserve(admin: Signer, amount: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, admin, "creditPool", this.id, "add_reserve", [i128(amount)]);
  }
  /** Admin takes the reserve back. Only possible while nothing is lent out. */
  removeReserve(admin: Signer, amount: bigint): Promise<TxResult<bigint>> {
    return write(this.cfg, admin, "creditPool", this.id, "remove_reserve", [i128(amount)]);
  }
  /** Admin ties new lending to the reserve. Can be lowered only while nothing is lent out. */
  setMinReserve(admin: Signer, bps: number): Promise<TxResult<void>> {
    return write(this.cfg, admin, "creditPool", this.id, "set_min_reserve", [u32(bps)]);
  }
  /** Anyone may pay the funders at the front of the line. Returns the shares still waiting. */
  processWithdrawals(signer: Signer, max = MAX_QUEUE_BATCH): Promise<TxResult<bigint>> {
    return write(this.cfg, signer, "creditPool", this.id, "process_withdrawals", [u32(max)]);
  }
}
