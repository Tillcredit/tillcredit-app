"use client";

import { bpsToPercent } from "@tillcredit/sdk";
import type { ReactNode } from "react";
import { useControls, usePoolStats, useReserve } from "@/lib/hooks";
import { Address } from "./Address";
import { Amount } from "./Amount";
import { Notice } from "./EmptyState";
import { Card } from "./StatCard";

/** What limits the co-op admin, so a funder can check it before depositing. */
export function Safeguards(): ReactNode {
  const controls = useControls().data;
  const reserve = useReserve().data;
  const lent = usePoolStats().data?.outstanding;
  if (controls === undefined || reserve === undefined) return null;
  if (!controls || !reserve) {
    return (
      <Notice tone="warn">
        This pool has no guardian, lending caps or co-op reserve yet. You are trusting the cooperative admin alone.
      </Notice>
    );
  }
  const { guardian, limits } = controls;
  const share = lent && lent > 0n ? Number((reserve.amount * 10_000n) / lent) : null;
  return (
    <Card title="Who protects your money">
      {!guardian && (
        <div className="mb-3">
          <Notice tone="warn">Nobody outside the cooperative checks its dealers. You are trusting its admin alone.</Notice>
        </div>
      )}
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        <Item label="Guardian" hint="Confirms every new dealer and any looser cap">
          {guardian ? <Address value={guardian} /> : "None"}
        </Item>
        <Item label="Co-op's own money at risk" hint="Pays for losses before funders do">
          <Amount value={reserve.amount} />
          {share !== null && ` (${bpsToPercent(share)} of what is lent)`}
          {reserve.minBps > 0 && `, at least ${bpsToPercent(reserve.minBps)}`}
        </Item>
        <Item label="Most one farmer can borrow">
          {limits.max_line > 0n ? <Amount value={limits.max_line} /> : "No cap"}
        </Item>
        <Item label="Most one dealer can receive in 30 days">
          {limits.max_dealer_window > 0n ? <Amount value={limits.max_dealer_window} /> : "No cap"}
        </Item>
      </dl>
    </Card>
  );
}

function Item({ label, hint, children }: { label: string; hint?: string; children: ReactNode }): ReactNode {
  return (
    <div>
      <dt className="text-ink/70">{label}</dt>
      <dd className="font-semibold text-soil">{children}</dd>
      {hint && <dd className="text-xs text-ink/70">{hint}</dd>}
    </div>
  );
}
