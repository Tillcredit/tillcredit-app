import { describe, expect, it } from "vitest";
import { TESTNET } from "../src/config.js";
import { CreditPoolClient } from "../src/pool.js";
import { InputVoucherClient } from "../src/voucher.js";
import { HarvestSettlementClient } from "../src/settlement.js";

// Read-only checks against the public testnet deployment. Run with TILLCREDIT_LIVE=1.
const live = process.env.TILLCREDIT_LIVE === "1";

describe.skipIf(!live)("testnet deployment (read-only)", () => {
  it("pool reports consistent totals", async () => {
    const s = await new CreditPoolClient(TESTNET).stats();
    expect(s.totalAssets).toBe(s.liquid + s.outstanding);
    expect(s.totalShares > 0n).toBe(true);
  });
  it("voucher and settlement share one admin", async () => {
    const [a, b] = await Promise.all([
      new InputVoucherClient(TESTNET).admin(),
      new HarvestSettlementClient(TESTNET).admin(),
    ]);
    expect(a).toBe(b);
  });
  it("decodes contract errors from the network", async () => {
    await expect(new HarvestSettlementClient(TESTNET).lot(999_999n)).rejects.toThrow(/Lot not found/);
  });
});
