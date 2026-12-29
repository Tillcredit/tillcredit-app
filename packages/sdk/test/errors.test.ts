import { describe, expect, it } from "vitest";
import { CONTRACT_ERRORS, decodeContractError, isMissingFunction } from "../src/errors";

describe("decodeContractError", () => {
  it("maps a contract error code to its message", () => {
    const e = decodeContractError("HostError: Error(Contract, #4)\nmore", "inputVoucher");
    expect(e.code).toBe(4);
    expect(e.message).toMatch(/not approved/);
  });
  it("explains a paused contract whichever contract raised it", () => {
    for (const c of ["creditPool", "inputVoucher", "harvestSettlement"] as const) {
      expect(decodeContractError("Error(Contract, #100)", c).message).toMatch(/paused/);
    }
  });
  it("falls back for unknown contracts", () => {
    const e = decodeContractError("Error(Contract, #9)");
    expect(e.code).toBe(9);
    expect(e.message).toBe("Contract error #9");
  });
  it("keeps non-contract errors readable", () => {
    const e = decodeContractError("Error(Budget, ExceededLimit)", "harvestSettlement");
    expect(e.code).toBeUndefined();
    expect(e.message).toContain("Budget");
  });
  it("tells an old contract apart from a failed call", () => {
    // Exactly what testnet RPC answers when v0.2.0 is asked for a v0.3.0 function.
    const old = "HostError: Error(WasmVm, MissingValue)";
    expect(isMissingFunction(decodeContractError(old, "creditPool"))).toBe(true);
    expect(isMissingFunction(decodeContractError("Error(Contract, #5)", "creditPool"))).toBe(false);
    expect(isMissingFunction(decodeContractError("HostError: Error(Storage, MissingValue)"))).toBe(false);
    expect(isMissingFunction(new Error("fetch failed"))).toBe(false);
  });
  it("has as many messages as each contract enum", () => {
    expect(Object.keys(CONTRACT_ERRORS.creditPool)).toHaveLength(13);
    expect(Object.keys(CONTRACT_ERRORS.inputVoucher)).toHaveLength(16);
    expect(Object.keys(CONTRACT_ERRORS.harvestSettlement)).toHaveLength(10);
  });
});
