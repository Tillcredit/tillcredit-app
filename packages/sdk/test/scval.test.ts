import {
  Account,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { addr, bytes32, i128, invoiceHash, struct, sym, u32, u64 } from "../src/scval";

const G = "GDG5MYHEHIRESWTR7L2QOL2ZH3KA2CB2PWAZGA3ZNN67SLN2JIRUKRSR";
const C = "CCG2N6DMY2VBSOHWXS3NBU7LGRVSR4GDZWD4O3DWMET3NYJYA4KV6XE2";
const PASS = "Test SDF Network ; September 2015";

/** Encode args into a real invoke transaction, serialize, parse back, decode the args. */
function roundTrip(args: xdr.ScVal[]): unknown[] {
  const tx = new TransactionBuilder(new Account(G, "0"), { fee: BASE_FEE, networkPassphrase: PASS })
    .addOperation(new Contract(C).call("redeem", ...args))
    .setTimeout(30)
    .build();
  const back = TransactionBuilder.fromXDR(tx.toXDR(), PASS);
  if (!("operations" in back)) throw new Error("fee bump");
  const op = back.operations[0];
  if (op?.type !== "invokeHostFunction") throw new Error("wrong op");
  if (op.func.type !== "hostFunctionTypeInvokeContract") throw new Error("not an invoke");
  return op.func.invokeContract.args.map((a: xdr.ScVal) => scValToNative(a));
}

describe("encoders", () => {
  it("encode addresses of both kinds", () => {
    expect(scValToNative(addr(G))).toBe(G);
    expect(scValToNative(addr(C))).toBe(C);
  });
  it("survive a real transaction round trip", () => {
    const invoice = new Uint8Array(32).fill(7);
    const out = roundTrip([addr(G), addr(C), i128(-5n), u32(800), u64(1_800_000_000n), sym("maize"), bytes32(invoice)]);
    expect(out[0]).toBe(G);
    expect(out[1]).toBe(C);
    expect(out[2]).toBe(-5n);
    expect(out[3]).toBe(800);
    expect(out[4]).toBe(1_800_000_000n);
    expect(out[5]).toBe("maize");
    expect(new Uint8Array(out[6] as Uint8Array)).toEqual(invoice);
  });
  it("reject out-of-range values", () => {
    expect(() => u32(-1)).toThrow();
    expect(() => u32(1.5)).toThrow();
    expect(() => u64(-1n)).toThrow();
  });
  it("encodes symbols and rejects invalid ones", () => {
    expect(scValToNative(sym("maize"))).toBe("maize");
    expect(() => sym("not ok")).toThrow();
    expect(() => sym("")).toThrow();
  });
  it("requires exactly 32 bytes for invoices", async () => {
    const h = await invoiceHash("receipt #1 – 2 bags NPK");
    expect(h.length).toBe(32);
    expect(() => bytes32(new Uint8Array(31))).toThrow();
  });
});

it("encodes a struct with its keys in the order the contracts need", () => {
  const v = struct({ max_line: i128(3n), max_dealer_window: i128(2n) });
  expect(v.toXDR("base64")).toBe(struct({ max_dealer_window: i128(2n), max_line: i128(3n) }).toXDR("base64"));
  expect(Object.entries(scValToNative(v) as object)).toEqual([["max_dealer_window", 2n], ["max_line", 3n]]);
});
