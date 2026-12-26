"use client";

import { fromUnits } from "@tillcredit/sdk";
import type { ReactNode } from "react";
import { useIndexer, usePoolStats, useWithdrawalQueue } from "@/lib/hooks";
import { Amount } from "./Amount";
import { StatCard } from "./StatCard";

export function PoolStats(): ReactNode {
  const pool = usePoolStats();
  const queue = useWithdrawalQueue();
  const idx = useIndexer("stats", (i) => i.stats());
  const s = pool.data;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard label="Pool size" hint="Free funds plus money lent to farmers">
        <Amount value={s?.totalAssets} />
      </StatCard>
      <StatCard label="Lent to farmers" hint="Spent at dealers, due at harvest">
        <Amount value={s?.outstanding} />
      </StatCard>
      <StatCard label="Free to lend">
        <Amount value={queue.data?.available ?? s?.liquid} />
      </StatCard>
      <StatCard label="Share value" hint="1.00 at launch; rises with repaid interest">
        {s ? fromUnits(s.sharePrice, 4) : "—"}
      </StatCard>
      {idx.data && (
        <>
          <StatCard label="Farmers with credit">{idx.data.farmers}</StatCard>
          <StatCard label="Spent at dealers">
            <Amount value={idx.data.redeemed_total} />
          </StatCard>
          <StatCard label="Repaid from harvests">
            <Amount value={idx.data.repaid_total} />
          </StatCard>
          <StatCard label="Paid to farmers">
            <Amount value={idx.data.paid_to_farmers} />
          </StatCard>
        </>
      )}
      {pool.isError && <p className="col-span-full text-sm text-red-700">Could not reach Soroban RPC: {pool.error.message}</p>}
    </div>
  );
}
