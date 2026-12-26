import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { Keypair, xdr } from "@stellar/stellar-sdk";
import { address, fakeChain, i128, struct, symbol, u32, u64, unit } from "./chain";

const farmers = Array.from({ length: 23 }, () => Keypair.random().publicKey());

function lot(status: string, cursor: number): Record<string, xdr.ScVal> {
  return {
    lot: struct({
      id: u64(7),
      buyer: address(Keypair.random().publicKey()),
      crop: symbol("maize"),
      levy_bps: u32(200),
      price_per_kg: i128(4_500_000),
      total_kg: i128(23 * 900),
      status: unit(status),
      cursor: u32(cursor),
      levy_total: i128(0),
    }),
    deliveries: xdr.ScVal.scvVec(farmers.map((f) => struct({ farmer: address(f), kg: i128(900) }))),
    paused: xdr.ScVal.scvBool(false),
  };
}

test("a half-paid lot shows how many farmers and batches are left", async ({ page }) => {
  await fakeChain(page, lot("Paid", 10));
  await page.goto("/lot/?id=7");
  await expect(page.getByText("10 of 23 farmers paid · 2 batches left")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "10");
  await expect(page.getByRole("button", { name: "Download CSV" })).toHaveCount(0);
});

test("an open lot has no progress bar", async ({ page }) => {
  await fakeChain(page, lot("Open", 0));
  await page.goto("/lot/?id=7");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lot #7");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
});

test("a settled lot can be downloaded without the indexer, and says what is missing", async ({ page }) => {
  await fakeChain(page, lot("Settled", 23));
  await page.goto("/lot/?id=7");
  await expect(page.getByText("23 of 23 farmers paid · all done")).toBeVisible();
  await expect(page.getByText("the repaid and paid columns will be empty")).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download CSV" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("tillcredit-lot-7-maize.csv");
  const lines = (await readFile(await file.path(), "utf8")).trim().split("\r\n");
  expect(lines).toHaveLength(24);
  expect(lines[1]).toBe(`${farmers[0]},900,405.0000000,8.1000000,,,`);
});
