import { afterEach, expect, it, vi } from "vitest";
import { IndexerClient } from "../src/indexer";

afterEach(() => vi.unstubAllGlobals());

it("asks for daily totals with only the bounds that were given", async () => {
  const fetch = vi.fn(async (_url: string) => new Response("[]"));
  vi.stubGlobal("fetch", fetch);
  const idx = new IndexerClient("https://idx.test");
  await idx.daily();
  await idx.daily({ from: "2026-12-01" });
  await idx.daily({ from: "2026-12-01", to: "2026-12-29" });
  expect(fetch.mock.calls.map((c) => c[0])).toEqual([
    "https://idx.test/v1/stats/daily",
    "https://idx.test/v1/stats/daily?from=2026-12-01",
    "https://idx.test/v1/stats/daily?from=2026-12-01&to=2026-12-29",
  ]);
});
