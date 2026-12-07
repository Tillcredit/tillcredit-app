import { describe, expect, it } from "vitest";
import { applyBps, bpsToPercent, fromUnits, toUnits } from "../src/units.js";

describe("toUnits", () => {
  it("parses whole and fractional amounts", () => {
    expect(toUnits("1")).toBe(10_000_000n);
    expect(toUnits("0.45")).toBe(4_500_000n);
    expect(toUnits("126.9")).toBe(1_269_000_000n);
    expect(toUnits("0.0000001")).toBe(1n);
  });
  it("rejects bad input instead of rounding", () => {
    expect(() => toUnits("0.00000001")).toThrow();
    expect(() => toUnits("-1")).toThrow();
    expect(() => toUnits("1e3")).toThrow();
    expect(() => toUnits("")).toThrow();
  });
});

describe("fromUnits", () => {
  it("formats with grouping and trimmed decimals", () => {
    expect(fromUnits(1_269_000_000n)).toBe("126.90");
    expect(fromUnits(100_200_000_000n)).toBe("10,020.00");
    expect(fromUnits(1n)).toBe("0.0000001");
    expect(fromUnits(0n)).toBe("0.00");
    expect(fromUnits(-5n * 10_000_000n)).toBe("-5.00");
  });
  it("round-trips", () => {
    for (const s of ["0.45", "8.1", "405", "10020.5"]) {
      expect(toUnits(fromUnits(toUnits(s), 0).replace(/,/g, ""))).toBe(toUnits(s));
    }
  });
});

describe("applyBps", () => {
  it("matches the spec worked example", () => {
    const gross = 900n * 4_500_000n; // 900 kg at 0.45
    expect(gross).toBe(4_050_000_000n);
    expect(applyBps(gross, 200)).toBe(81_000_000n); // 8.10 levy
    expect(applyBps(250n * 10_000_000n, 800)).toBe(200_000_000n); // 20 fee
  });
  it("floors", () => {
    expect(applyBps(99n, 100)).toBe(0n);
  });
  it("formats percent", () => {
    expect(bpsToPercent(800)).toBe("8%");
    expect(bpsToPercent(250)).toBe("2.5%");
  });
});
