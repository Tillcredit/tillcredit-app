import { expect, test, type Page } from "@playwright/test";

const UNIT = 10_000_000;
const quiet = { redeemed: "0", repaid: "0", paid_to_farmers: "0", levy: "0" };
const days = Array.from({ length: 30 }, (_, i) => ({ day: new Date(Date.UTC(2026, 10, 30 + i)).toISOString().slice(0, 10), ...quiet }));

/** The home page with only the indexer's daily route answering. The build must have an indexer URL. */
async function home(page: Page, daily: object | null): Promise<void> {
  await page.route(/^https:\/\//, (r) => {
    if (!r.request().url().endsWith("/v1/stats/daily")) return r.abort();
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    return daily ? r.fulfill({ headers, json: daily }) : r.fulfill({ status: 404, headers, json: { error: { code: "not_found", message: "no such route" } } });
  });
  await page.goto("/");
}

const busy = days.map((d, i) =>
  i === 24 ? { ...d, redeemed: `${500 * UNIT}`, repaid: `${540 * UNIT}`, paid_to_farmers: `${482 * UNIT}` } : i === 29 ? { ...d, redeemed: `${250 * UNIT}` } : d,
);

test("daily charts show the total, one day on hover, and the same day in every chart", async ({ page }) => {
  await home(page, busy);
  const spent = page.getByRole("slider", { name: "Spent at dealers, by day" });
  const repaid = page.getByRole("slider", { name: "Repaid to the pool, by day" });
  await expect(spent).toHaveAttribute("aria-valuetext", "30-day total: 750.00 TUSDC");
  await spent.locator("> div").nth(24).hover();
  await expect(spent).toHaveAttribute("aria-valuetext", "24 Dec: 500.00 TUSDC");
  await expect(repaid).toHaveAttribute("aria-valuetext", "24 Dec: 540.00 TUSDC");
  // One scale for all three: the top is 1,000, so 500 is half of it.
  const [plot, bar] = [await spent.boundingBox(), await spent.locator("> div").nth(24).locator("> div").boundingBox()];
  expect((bar?.height ?? 0) / (plot?.height ?? 1)).toBeCloseTo(0.5, 1);
  if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT, fullPage: true });
});

test("daily charts work from the keyboard and as a table", async ({ page }) => {
  await home(page, busy);
  const spent = page.getByRole("slider", { name: "Spent at dealers, by day" });
  await spent.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(spent).toHaveAttribute("aria-valuetext", "29 Dec: 250.00 TUSDC");
  await page.keyboard.press("Home");
  await expect(spent).toHaveAttribute("aria-valuetext", "30 Nov: 0.00 TUSDC");
  await page.keyboard.press("Escape");
  await expect(spent).toHaveAttribute("aria-valuetext", "30-day total: 750.00 TUSDC");
  await page.getByText("Show as a table").click();
  await expect(page.getByRole("row")).toHaveCount(3);
  await expect(page.getByRole("row", { name: "24 Dec 500.00 540.00 482.00" })).toBeVisible();
});

test("a quiet month says so", async ({ page }) => {
  await home(page, days);
  await expect(page.getByText("No money moved in this period.")).toBeVisible();
  await expect(page.getByRole("slider")).toHaveCount(0);
});

test("an indexer without daily totals hides the section", async ({ page }) => {
  const answered = page.waitForResponse(/stats\/daily$/);
  await home(page, null);
  await answered;
  await expect(page.getByRole("heading", { name: "How it works" })).toBeVisible();
  await expect(page.getByText("Last 30 days")).toHaveCount(0);
});
