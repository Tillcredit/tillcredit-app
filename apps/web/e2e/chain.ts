import type { Page } from "@playwright/test";
import { nativeToScVal, SorobanDataBuilder, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { TESTNET } from "./wallet";

/**
 * Answers the app's contract reads with fixed values, by function name. Everything else on the
 * network fails, so a page can be tested in states that are rare on testnet.
 */
export async function fakeChain(page: Page, reads: Record<string, xdr.ScVal>): Promise<void> {
  await page.route(/^https:\/\//, async (route) => {
    const body = route.request().postDataJSON() as { id: number; method: string; params: { transaction: string } } | null;
    if (body?.method !== "simulateTransaction") return route.abort();
    const tx = TransactionBuilder.fromXDR(body.params.transaction, TESTNET);
    const op = tx.operations[0];
    const name = op?.type === "invokeHostFunction" && op.func.type === "hostFunctionTypeInvokeContract"
        ? op.func.invokeContract.functionName.toString()
        : "";
    const value = reads[name];
    const result = value
      ? {
          latestLedger: 1,
          minResourceFee: "1",
          transactionData: new SorobanDataBuilder().build().toXDR("base64"),
          results: [{ auth: [], xdr: value.toXDR("base64") }],
        }
      : { latestLedger: 1, error: "HostError: Error(WasmVm, MissingValue)" };
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { jsonrpc: "2.0", id: body.id, result },
    });
  });
}

/** A contract struct: a map with symbol keys in sorted order. */
export function struct(fields: Record<string, xdr.ScVal>): xdr.ScVal {
  return xdr.ScVal.scvMap(
    Object.keys(fields)
      .sort()
      .map((k) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(k), val: fields[k] as xdr.ScVal })),
  );
}

export const i128 = (n: number | bigint): xdr.ScVal => nativeToScVal(n, { type: "i128" });
export const u32 = (n: number): xdr.ScVal => nativeToScVal(n, { type: "u32" });
export const u64 = (n: number): xdr.ScVal => nativeToScVal(n, { type: "u64" });
export const address = (a: string): xdr.ScVal => nativeToScVal(a, { type: "address" });
export const symbol = (s: string): xdr.ScVal => xdr.ScVal.scvSymbol(s);
export const unit = (variant: string): xdr.ScVal => xdr.ScVal.scvVec([symbol(variant)]);
