import { expect, test } from "@playwright/test";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { fakeFreighter, TESTNET } from "./wallet";

const ANYONE = "GDG5MYHEHIRESWTR7L2QOL2ZH3KA2CB2PWAZGA3ZNN67SLN2JIRUKRSR";
const MAINNET = "Public Global Stellar Network ; September 2015";

test.describe("wallet network", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/^https:\/\//, (r) => r.abort());
  });

  test("on mainnet every transaction button is off and the page says how to fix it", async ({ page }) => {
    await fakeFreighter(page, { address: ANYONE, passphrase: MAINNET });
    await page.goto("/pool/");
    await expect(page.getByRole("alert").filter({ hasText: "choose Test Net" })).toBeVisible();
    await page.getByLabel(/^Amount/).first().fill("5");
    await expect(page.getByRole("button", { name: "Deposit" })).toBeDisabled();
  });

  test("on testnet there is no warning", async ({ page }) => {
    await fakeFreighter(page, { address: ANYONE, passphrase: TESTNET });
    await page.goto("/pool/");
    await page.getByLabel(/^Amount/).first().fill("5");
    await expect(page.getByRole("button", { name: "Deposit" })).toBeEnabled();
    await expect(page.getByText("choose Test Net")).toHaveCount(0);
  });
});

// Signs real testnet transactions on a throwaway v0.3.0 deployment whose pool has less free money
// than the account's shares are worth. See "Testing" in the README.
const secret = process.env.TILLCREDIT_STAGE_SECRET;
test.describe("withdrawal queue on testnet", () => {
  test.skip(!secret, "set TILLCREDIT_STAGE_SECRET");

  test("a funder waits in line and then changes their mind", async ({ page }) => {
    test.setTimeout(90_000);
    const key = Keypair.fromSecret(secret ?? "");
    await fakeFreighter(page, {
      address: key.publicKey(),
      passphrase: TESTNET,
      sign: (xdr) => {
        const tx = TransactionBuilder.fromXDR(xdr, TESTNET);
        tx.sign(key);
        return tx.toXDR();
      },
    });
    page.on("response", (r) => {
      if (r.status() >= 400) console.log("HTTP", r.status(), r.url());
    });
    await page.goto("/pool/");
    const mine = page.getByRole("listitem").filter({ hasText: "You" });
    await expect(page.getByText("Free in pool now")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Waiting to withdraw" })).toBeVisible({ timeout: 20_000 });
    const before = await mine.count();

    await page.getByLabel(/^Amount/).nth(1).fill("40");
    await page.getByRole("button", { name: "Wait in line" }).click();
    await expect(mine).toHaveCount(before + 1, { timeout: 40_000 });
    if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT, fullPage: true });
    await mine.last().getByRole("button", { name: "Cancel" }).click();
    await expect(mine).toHaveCount(before, { timeout: 40_000 });
  });
});
