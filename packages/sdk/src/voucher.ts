import type { xdr } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config.js";
import { read, write, type Signer, type TxResult } from "./rpc.js";
import { addr, bytes32, i128, u32, u64 } from "./scval.js";
import type { CreditLine } from "./types.js";

/** Client for the input-voucher contract: dealers, credit lines, redemptions. */
export class InputVoucherClient {
  constructor(private readonly cfg: NetworkConfig) {}

  private get id(): string {
    return this.cfg.contracts.inputVoucher;
  }
  private r<T>(method: string, args: xdr.ScVal[] = []): Promise<T> {
    return read<T>(this.cfg, "inputVoucher", this.id, method, args);
  }
  private w<T>(signer: Signer, method: string, args: xdr.ScVal[]): Promise<TxResult<T>> {
    return write<T>(this.cfg, signer, "inputVoucher", this.id, method, args);
  }

  admin(): Promise<string> {
    return this.r("admin");
  }
  isDealer(dealer: string): Promise<boolean> {
    return this.r("is_dealer", [addr(dealer)]);
  }
  debtOf(farmer: string): Promise<bigint> {
    return this.r("debt_of", [addr(farmer)]);
  }
  async creditLine(farmer: string): Promise<CreditLine | null> {
    const line = await this.r<CreditLine | null | undefined>("credit_line", [addr(farmer)]);
    return line ?? null;
  }

  /** Cooperative admin approves an agro-dealer. */
  approveDealer(admin: Signer, dealer: string): Promise<TxResult<void>> {
    return this.w(admin, "approve_dealer", [addr(dealer)]);
  }
  revokeDealer(admin: Signer, dealer: string): Promise<TxResult<void>> {
    return this.w(admin, "revoke_dealer", [addr(dealer)]);
  }

  /** Cooperative admin opens a season line. `expiresAt` is unix seconds. */
  openCredit(
    admin: Signer,
    farmer: string,
    limit: bigint,
    interestBps: number,
    expiresAt: bigint,
  ): Promise<TxResult<void>> {
    return this.w(admin, "open_credit", [addr(farmer), i128(limit), u32(interestBps), u64(expiresAt)]);
  }

  /** Farmer spends credit at an approved dealer. The pool pays the dealer directly. */
  redeem(farmer: Signer, dealer: string, amount: bigint, invoice: Uint8Array): Promise<TxResult<void>> {
    return this.w(farmer, "redeem", [addr(farmer.address), addr(dealer), i128(amount), bytes32(invoice)]);
  }

  /** Cooperative admin writes off an unpaid line after the season. Returns principal lost. */
  writeOff(admin: Signer, farmer: string): Promise<TxResult<bigint>> {
    return this.w(admin, "write_off", [addr(farmer)]);
  }
}
