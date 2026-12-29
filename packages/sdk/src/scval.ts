import { Address, nativeToScVal, scValToNative, xdr } from "@stellar/stellar-sdk";

/** Encoders for every argument type the TillCredit contracts take. */
export const addr = (a: string): xdr.ScVal => new Address(a).toScVal();
export const i128 = (v: bigint): xdr.ScVal => nativeToScVal(v, { type: "i128" });
export const u32 = (v: number): xdr.ScVal => {
  if (!Number.isInteger(v) || v < 0 || v > 0xffff_ffff) throw new Error(`not a u32: ${v}`);
  return nativeToScVal(v, { type: "u32" });
};
export const u64 = (v: bigint): xdr.ScVal => {
  if (v < 0n || v > 0xffff_ffff_ffff_ffffn) throw new Error(`not a u64: ${v}`);
  return nativeToScVal(v, { type: "u64" });
};
export const sym = (s: string): xdr.ScVal => {
  if (!/^[A-Za-z0-9_]{1,32}$/.test(s)) throw new Error(`not a symbol: "${s}"`);
  return nativeToScVal(s, { type: "symbol" });
};
export const bytes32 = (b: Uint8Array): xdr.ScVal => {
  if (b.length !== 32) throw new Error(`need 32 bytes, got ${b.length}`);
  return xdr.ScVal.scvBytes(Buffer.from(b));
};

/** A contract struct: a map with symbol keys in sorted order. */
export function struct(fields: Record<string, xdr.ScVal>): xdr.ScVal {
  return xdr.ScVal.scvMap(
    Object.entries(fields)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, val]) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val })),
  );
}

/** Decode a contract return value to plain JS (i128/u64 → bigint, Address → string). */
export function decode(v: xdr.ScVal): unknown {
  return scValToNative(v);
}

/** SHA-256 of a dealer receipt, used as the `invoice` argument of `redeem`. */
export async function invoiceHash(receipt: string): Promise<Uint8Array> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(receipt));
  return new Uint8Array(digest);
}
