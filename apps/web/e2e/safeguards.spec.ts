import { expect, test } from "@playwright/test";
import { Keypair, xdr } from "@stellar/stellar-sdk";
import { address, fakeChain, i128, struct, symbol, u32, u64, unit } from "./chain";
import { fakeFreighter, TESTNET } from "./wallet";

const key = (): string => Keypair.random().publicKey();
const none = xdr.ScVal.scvVoid();
const bool = (b: boolean): xdr.ScVal => xdr.ScVal.scvBool(b);
const limits = (line: number, dealer: number): xdr.ScVal => struct({ max_line: i128(line), max_dealer_window: i128(dealer) });
const USDC = 10_000_000;

const pool = {
  total_assets: i128(1000 * USDC),
  liquid: i128(600 * USDC),
  outstanding: i128(400 * USDC),
  total_shares: i128(1000 * USDC),
  paused: bool(false),
};

test("a pool on older contracts says it has no safeguards", async ({ page }) => {
  await fakeChain(page, pool);
  await page.goto("/pool/");
  await expect(page.getByText("You are trusting the cooperative admin alone.")).toBeVisible();
  await expect(page.getByText("Who protects your money")).toHaveCount(0);
});

test("funders see the guardian, the reserve and the caps", async ({ page }) => {
  await fakeChain(page, {
    ...pool,
    guardian: address(key()),
    limits: limits(300 * USDC, 0),
    pending_limits: none,
    reserve: i128(50 * USDC),
    min_reserve_bps: u32(1000),
  });
  await page.goto("/pool/");
  await expect(page.getByText("(12.5% of what is lent), at least 10%")).toBeVisible();
  await expect(page.getByText("300.00")).toBeVisible();
  await expect(page.getByText("No cap")).toHaveCount(1);
  await expect(page.getByText("trusting")).toHaveCount(0);
});

function openLot(farmers: string[], signed: xdr.ScVal[]): Record<string, xdr.ScVal> {
  return {
    lot: struct({
      id: u64(7), buyer: address(key()), crop: symbol("maize"), levy_bps: u32(200), price_per_kg: i128(4_500_000),
      total_kg: i128(farmers.length * 900), status: unit("Open"), cursor: u32(0), levy_total: i128(0),
    }),
    deliveries: xdr.ScVal.scvVec(farmers.map((f) => struct({ farmer: address(f), kg: i128(900) }))),
    signatures: xdr.ScVal.scvVec(signed),
    paused: bool(false),
  };
}

test("a disputed weight is shown before the lot is paid", async ({ page }) => {
  await fakeChain(page, openLot([key(), key(), key()], [i128(900), i128(1200), none]));
  await page.goto("/lot/?id=7");
  await expect(page.getByText("One farmer says their weight is wrong.")).toBeVisible();
  await expect(page.getByText("2 of 3 farmers signed for their weight.")).toBeVisible();
  await expect(page.getByRole("cell", { name: "1,200 (disputed)" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "agreed" })).toHaveCount(1);
  await expect(page.getByRole("cell", { name: "not signed" })).toHaveCount(1);
});

test("the deliveries table does not widen the page on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await fakeChain(page, openLot([key(), key()], [i128(1200), none]));
  await page.goto("/lot/?id=7");
  await expect(page.getByRole("cell", { name: "1,200 (disputed)" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("a farmer can answer for their own weight, in Swahili", async ({ page }) => {
  const me = key();
  await fakeFreighter(page, { address: me, passphrase: TESTNET });
  await fakeChain(page, openLot([key(), me], [none, i128(1000)]));
  await page.goto("/lot/?id=7");
  await expect(page.getByText("You said it should be 1,000 kg.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Say it is wrong" })).toBeDisabled();
  await page.getByLabel("No, I delivered (kg)").fill("950");
  await expect(page.getByRole("button", { name: "Say it is wrong" })).toBeEnabled();
  await page.getByRole("button", { name: "Kiswahili" }).click();
  await expect(page.getByRole("button", { name: "Ndiyo, ni sahihi" })).toBeEnabled();
  await expect(page.getByText("has not been checked by a native speaker")).toBeVisible();
});

function farmerChain(dueAt: number): Record<string, xdr.ScVal> {
  return {
    credit_line: struct({
      limit: i128(300 * USDC), drawn: i128(100 * USDC), principal: i128(100 * USDC), interest: i128(8 * USDC),
      interest_bps: u32(800), expires_at: u64(4_000_000_000),
    }),
    due_at: u64(dueAt),
    is_dealer: bool(true),
    held: i128(0),
    balance: i128(0),
    paused: bool(false),
  };
}

test("the dealer's code opens the farmer's page filled in", async ({ page }) => {
  const shop = key();
  await fakeFreighter(page, { address: shop, passphrase: TESTNET });
  await fakeChain(page, farmerChain(4_000_000_000));
  await page.goto("/dealer/");
  await page.getByLabel(/^Price/).fill("1250.50");
  await expect(page.getByRole("img", { name: "Payment link for this shop" })).toBeVisible();
  await page.getByRole("link", { name: "Open the link" }).click();
  await expect(page.getByLabel("Dealer address")).toHaveValue(shop);
  await expect(page.getByLabel(/^Amount/)).toHaveValue("1250.5");
  await expect(page.getByText("Check the shop and the amount before you pay.")).toBeVisible();
  // Nothing is paid until the farmer adds the receipt and signs.
  await expect(page.getByRole("button", { name: "Pay dealer from my credit" })).toBeDisabled();
});

test("the farmer sees when to repay, and is told when it is late", async ({ page }) => {
  await fakeFreighter(page, { address: key(), passphrase: TESTNET });
  await fakeChain(page, farmerChain(1_600_000_000));
  await page.goto("/farmer/");
  await expect(page.getByText("Repay by")).toBeVisible();
  await expect(page.getByText("Your debt is past its date.")).toBeVisible();
});

test("the co-op cannot write off a debt that is not due", async ({ page }) => {
  const admin = key();
  await fakeFreighter(page, { address: admin, passphrase: TESTNET });
  const chain = { ...farmerChain(4_000_000_000), admin: address(admin), operator: address(admin), levy_bps: u32(200) };
  await fakeChain(page, chain);
  await page.goto("/coop/");
  await page.getByLabel("Farmer address").fill(key());
  await expect(page.getByRole("button", { name: "Give 30 more days" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Write off" })).toBeDisabled();
});
