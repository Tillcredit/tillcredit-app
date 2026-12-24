import type { NetworkConfig } from "./config";
import { read, write, type Signer, type TxResult } from "./rpc";
import { addr, i128 } from "./scval";
import type { PoolStats } from "./types";
import { UNIT } from "./units";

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
}
