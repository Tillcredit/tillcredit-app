import { describe, expect, it } from "vitest";
import { TESTNET } from "../src/config";
import { CreditPoolClient } from "../src/pool";
import { InputVoucherClient } from "../src/voucher";
import { HarvestSettlementClient } from "../src/settlement";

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
  it("reads the v0.2.0 functions with the shapes the SDK declares", async () => {
    const farmer = "GCKHAMAI547OMGI7E5K73QQ6RL6YKWCBH75ZBSHXU26EXYATS2OT2H7J"; // settled smoke-test farmer
    const settlement = new HarvestSettlementClient(TESTNET);
    const [record, held, lot, paused] = await Promise.all([
      new InputVoucherClient(TESTNET).creditRecord(farmer),
      settlement.held(farmer),
      settlement.lot(1n),
      new CreditPoolClient(TESTNET).paused(),
    ]);
    expect(record).toMatchObject({ lines_opened: 1, debts_cleared: 1, defaults: 0, repaid: 2_700_000_000n });
    expect(held).toBe(0n);
    expect(lot).toMatchObject({ levy_bps: 200, status: "Settled", total_kg: 1000n });
    expect(typeof paused).toBe("boolean");
  });
  it("decodes contract errors from the network", async () => {
    await expect(new HarvestSettlementClient(TESTNET).lot(999_999n)).rejects.toThrow(/Lot not found/);
  });
});
