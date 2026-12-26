import type { xdr } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config";
import { read, readSince, write, type Signer, type TxResult } from "./rpc";
import { addr, bytes32, i128, u32, u64 } from "./scval";
import type { CreditLine, CreditRecord } from "./types";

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
  /** Who runs daily work: the admin, unless another key was named (contracts v0.3.0). */
  operator(): Promise<string> {
    return readSince(this.r<string>("operator"), () => this.admin());
  }
  /** Admin hands daily work to another key. Name the admin to take it back. */
  setOperator(admin: Signer, operator: string): Promise<TxResult<void>> {
    return this.w(admin, "set_operator", [addr(operator)]);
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

  /** Lifetime borrowing and repayment history. All zeros for an unknown farmer. */
  creditRecord(farmer: string): Promise<CreditRecord> {
    return this.r("credit_record", [addr(farmer)]);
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

  /** Pay down a farmer's debt from the signer's wallet. Returns the debt left. */
  repay(payer: Signer, farmer: string, amount: bigint): Promise<TxResult<bigint>> {
    return this.w(payer, "repay", [addr(payer.address), addr(farmer), i128(amount)]);
  }

  /** Cooperative admin writes off an unpaid line after the season. Returns principal lost. */
  writeOff(admin: Signer, farmer: string): Promise<TxResult<bigint>> {
    return this.w(admin, "write_off", [addr(farmer)]);
  }
}
