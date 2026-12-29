import type { xdr } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config";
import { read, readSince, write, type Signer, type TxResult } from "./rpc";
import { addr, i128, sym, u32, u64 } from "./scval";
import { normalizeLot, type Delivery, type Lot, type RawLot } from "./types";

/** Farmers paid per `distribute` call; matches MAX_BATCH in the contract. */
export const MAX_BATCH = 10;

/** Client for the harvest-settlement contract: lots, deliveries, buyer payment, payouts. */
export class HarvestSettlementClient {
  constructor(private readonly cfg: NetworkConfig) {}

  private get id(): string {
    return this.cfg.contracts.harvestSettlement;
  }
  private r<T>(method: string, args: xdr.ScVal[] = []): Promise<T> {
    return read<T>(this.cfg, "harvestSettlement", this.id, method, args);
  }
  private w<T>(signer: Signer, method: string, args: xdr.ScVal[]): Promise<TxResult<T>> {
    return write<T>(this.cfg, signer, "harvestSettlement", this.id, method, args);
  }

  async lot(id: bigint): Promise<Lot> {
    return normalizeLot(await this.r<RawLot>("lot", [u64(id)]));
  }
  deliveries(id: bigint): Promise<Delivery[]> {
    return this.r("deliveries", [u64(id)]);
  }
  /**
   * The weight each farmer signed for, in the order of `deliveries`; null means not signed.
   * Null as a whole on contracts older than v0.4.0.
   */
  async signatures(id: bigint): Promise<(bigint | null)[] | null> {
    const s = await readSince<(bigint | null | undefined)[] | null>(this.r("signatures", [u64(id)]), () => null);
    return s ? s.map((x) => x ?? null) : null;
  }
  levyBps(): Promise<number> {
    return this.r("levy_bps");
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

  /**
   * Read lots by id from 1 upward until one is missing. Used when the indexer is not
   * reachable; stops after `max` lots.
   */
  async lotsFromChain(max = 50): Promise<Lot[]> {
    const out: Lot[] = [];
    for (let i = 1n; i <= BigInt(max); i++) {
      try {
        out.push(await this.lot(i));
      } catch {
        break;
      }
    }
    return out;
  }

  /** Admin opens a lot. `pricePerKg` is in base units. Returns the lot id. */
  createLot(admin: Signer, buyer: string, crop: string, pricePerKg: bigint): Promise<TxResult<bigint>> {
    return this.w(admin, "create_lot", [addr(buyer), sym(crop), i128(pricePerKg)]);
  }
  recordDelivery(admin: Signer, lotId: bigint, farmer: string, kg: bigint): Promise<TxResult<void>> {
    return this.w(admin, "record_delivery", [u64(lotId), addr(farmer), i128(kg)]);
  }
  /** Operator replaces a wrong weight in an open lot. Zero removes the delivery. */
  correctDelivery(operator: Signer, lotId: bigint, farmer: string, kg: bigint): Promise<TxResult<void>> {
    return this.w(operator, "correct_delivery", [u64(lotId), addr(farmer), i128(kg)]);
  }
  /** Farmer signs for the weight they delivered. Returns whether it matches the record. */
  signDelivery(farmer: Signer, lotId: bigint, kg: bigint): Promise<TxResult<boolean>> {
    return this.w(farmer, "sign_delivery", [u64(lotId), addr(farmer.address), i128(kg)]);
  }
  cancelLot(admin: Signer, lotId: bigint): Promise<TxResult<void>> {
    return this.w(admin, "cancel_lot", [u64(lotId)]);
  }
  /**
   * Buyer pays the whole lot. Pass the total the buyer was shown: if the lot changed since,
   * the contract refuses instead of charging a different amount. Returns the amount paid.
   */
  payLot(buyer: Signer, lotId: bigint, expectedTotal: bigint): Promise<TxResult<bigint>> {
    return this.w(buyer, "pay_lot", [u64(lotId), i128(expectedTotal)]);
  }
  /** Money held for an account whose payout could not be delivered. */
  held(account: string): Promise<bigint> {
    return this.r("held", [addr(account)]);
  }
  /** Deliver held money. Anyone may sign; it can only go to `account`. */
  claim(signer: Signer, account: string): Promise<TxResult<bigint>> {
    return this.w(signer, "claim", [addr(account)]);
  }
  /** Anyone pays out the next batch of farmers. Returns how many are still unpaid. */
  distribute(signer: Signer, lotId: bigint, max = MAX_BATCH): Promise<TxResult<number>> {
    return this.w(signer, "distribute", [u64(lotId), u32(max)]);
  }
}
