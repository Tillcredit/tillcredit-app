import { describe, expect, it } from "vitest";
import { CONTRACT_ERRORS, decodeContractError } from "../src/errors";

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
  it("has as many messages as each contract enum", () => {
    expect(Object.keys(CONTRACT_ERRORS.creditPool)).toHaveLength(9);
    expect(Object.keys(CONTRACT_ERRORS.inputVoucher)).toHaveLength(11);
    expect(Object.keys(CONTRACT_ERRORS.harvestSettlement)).toHaveLength(9);
  });
});
