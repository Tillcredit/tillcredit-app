import { describe, expect, it } from "vitest";
import { payoutRowsFromChain, payoutsCsv, settlementProgress } from "../src/payouts";

describe("settlementProgress", () => {
  it("counts farmers and batches left", () => {
    expect(settlementProgress({ status: "Paid", cursor: 10 }, 23, 10)).toEqual({ paid: 10, total: 23, batchesLeft: 2 });
    expect(settlementProgress({ status: "Paid", cursor: 0 }, 10, 10)?.batchesLeft).toBe(1);
  });
  it("is complete once settled and absent before payment", () => {
    expect(settlementProgress({ status: "Settled", cursor: 3 }, 3, 10)).toEqual({ paid: 3, total: 3, batchesLeft: 0 });
    expect(settlementProgress({ status: "Open", cursor: 0 }, 3, 10)).toBeNull();
    expect(settlementProgress({ status: "Cancelled", cursor: 0 }, 3, 10)).toBeNull();
  });
});

describe("payoutsCsv", () => {
  // The worked example in the contract spec.
  const row = { farmer: "GA", kg: 900n, gross: 4_050_000_000n, levy: 81_000_000n };

  it("writes full precision without thousands separators", () => {
    const csv = payoutsCsv([{ ...row, gross: 40_500_000_000_001n, repaid: 2_700_000_000n, paid: 0n, txHash: "ab" }]);
    expect(csv).toBe(
      "farmer,kg,gross,levy,repaid_to_pool,paid_to_farmer,transaction\r\n" +
        "GA,900,4050000.0000001,8.1000000,270.0000000,0.0000000,ab\r\n",
    );
  });
  it("leaves unknown values empty instead of 0", () => {
    const rows = payoutRowsFromChain({ price_per_kg: 4_500_000n, levy_bps: 200 }, [{ farmer: "GA", kg: 900n }]);
    expect(rows).toEqual([row]);
    expect(payoutsCsv(rows).split("\r\n")[1]).toBe("GA,900,405.0000000,8.1000000,,,");
  });
});
