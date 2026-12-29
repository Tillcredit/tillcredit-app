import type { xdr } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config";
import { read, readSince, write, type Signer, type TxResult } from "./rpc";
import { addr, bytes32, i128, struct, u32, u64 } from "./scval";
import type { CreditLine, CreditRecord, DealerWindow, LendingControls, Limits } from "./types";

const limitsArg = (l: Limits): xdr.ScVal =>
  struct({ max_line: i128(l.max_line), max_dealer_window: i128(l.max_dealer_window) });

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

  /** Guardian and caps, or null on contracts older than v0.4.0. */
  controls(): Promise<LendingControls | null> {
    const read = Promise.all([
      this.r<string | null | undefined>("guardian"),
      this.r<Limits>("limits"),
      this.r<Limits | null | undefined>("pending_limits"),
    ]);
    return readSince<LendingControls | null>(
      read.then(([guardian, limits, pending]) => ({ guardian: guardian ?? null, limits, pendingLimits: pending ?? null })),
      () => null,
    );
  }
  /** True while a dealer waits for the guardian. */
  isPendingDealer(dealer: string): Promise<boolean> {
    return readSince<boolean>(this.r("is_pending_dealer", [addr(dealer)]), () => false);
  }
  dealerWindow(dealer: string): Promise<DealerWindow | null> {
    return readSince<DealerWindow | null>(this.r("dealer_window", [addr(dealer)]), () => null);
  }
  /** When the farmer's debt can first be written off. Null without a line or before v0.4.0. */
  async dueAt(farmer: string): Promise<bigint | null> {
    return (await readSince<bigint | null | undefined>(this.r("due_at", [addr(farmer)]), () => null)) ?? null;
  }
  /** Debts cleared after their due date. Null on contracts older than v0.4.0. */
  lateRepayments(farmer: string): Promise<number | null> {
    return readSince<number | null>(this.r("late_repayments", [addr(farmer)]), () => null);
  }

  /** Admin names a guardian. The first one accepts; later ones need the current guardian. */
  proposeGuardian(admin: Signer, guardian: string): Promise<TxResult<void>> {
    return this.w(admin, "propose_guardian", [addr(guardian)]);
  }
  /** Signed by the current guardian, or by `guardian` itself if there is none yet. */
  confirmGuardian(signer: Signer, guardian: string): Promise<TxResult<void>> {
    return this.w(signer, "confirm_guardian", [addr(guardian)]);
  }
  confirmDealer(guardian: Signer, dealer: string): Promise<TxResult<void>> {
    return this.w(guardian, "confirm_dealer", [addr(dealer)]);
  }
  /** Tighter caps apply at once. With a guardian, looser ones wait for them. */
  setLimits(admin: Signer, limits: Limits): Promise<TxResult<void>> {
    return this.w(admin, "set_limits", [limitsArg(limits)]);
  }
  confirmLimits(guardian: Signer, expected: Limits): Promise<TxResult<void>> {
    return this.w(guardian, "confirm_limits", [limitsArg(expected)]);
  }
  /** Operator gives a farmer more time. `dueAt` is unix seconds and can only move later. */
  extendDue(operator: Signer, farmer: string, dueAt: bigint): Promise<TxResult<void>> {
    return this.w(operator, "extend_due", [addr(farmer), u64(dueAt)]);
  }

  /** Cooperative admin approves an agro-dealer. With a guardian, this only proposes it. */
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

  /** Cooperative admin writes off an unpaid line after its due date. Returns principal lost. */
  writeOff(admin: Signer, farmer: string): Promise<TxResult<bigint>> {
    return this.w(admin, "write_off", [addr(farmer)]);
  }
}
