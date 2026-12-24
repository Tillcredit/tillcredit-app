import { expect, test } from "@playwright/test";

const LIVE = process.env.TILLCREDIT_LIVE === "1";

const pages: [path: string, heading: string][] = [
  ["/", "Farm-input credit that repays itself from the harvest."],
  ["/pool/", "Fund the pool"],
  ["/farmer/", "Farmer"],
  ["/dealer/", "Dealer"],
  ["/coop/", "Cooperative"],
  ["/buyer/", "Buyer"],
  ["/record/", "Credit history"],
];

// With RPC and the indexer unreachable every page must still render and explain itself.
test.describe("offline", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/^https:\/\//, (r) => r.abort());
  });

  for (const [path, heading] of pages) {
    test(`${path} renders without a network`, async ({ page }) => {
      const crashes: string[] = [];
      page.on("pageerror", (e) => crashes.push(e.message));
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole("contentinfo")).toContainText("Testnet only");
      expect(crashes).toEqual([]);
    });
  }

  test("credit history refuses something that is not an address", async ({ page }) => {
    await page.goto("/record/?address=hello");
    await expect(page.getByText("This is not a Stellar address.")).toBeVisible();
  });
});

// Reads the public testnet deployment. Run with TILLCREDIT_LIVE=1.
test.describe("live testnet", () => {
  test.skip(!LIVE, "set TILLCREDIT_LIVE=1");

  test("shows a settled farmer's credit history", async ({ page }) => {
    await page.goto("/record/?address=GCKHAMAI547OMGI7E5K73QQ6RL6YKWCBH75ZBSHXU26EXYATS2OT2H7J");
    await expect(page.getByText("Debts fully repaid")).toBeVisible();
    await expect(page.getByText("270.00")).toBeVisible();
  });

  test("shows a settled lot", async ({ page }) => {
    await page.goto("/lot/?id=1");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Lot #1");
    await expect(page.getByText("Settled")).toBeVisible();
  });
});
