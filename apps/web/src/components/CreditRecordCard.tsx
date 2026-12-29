"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCreditRecord, useLateRepayments } from "@/lib/hooks";
import { Amount } from "./Amount";
import { EmptyState } from "./EmptyState";
import { Card } from "./StatCard";

/** Lifetime credit history of one farmer, read from the input-voucher contract. */
export function CreditRecordCard({ address, shareLink = false }: { address: string; shareLink?: boolean }): ReactNode {
  const record = useCreditRecord(address);
  const r = record.data;
  const late = useLateRepayments(address).data;
  return (
    <Card title="Credit history">
      {record.isError ? (
        <EmptyState>Could not read the credit history: {record.error.message}</EmptyState>
      ) : !r ? (
        <p className="text-ink/70">Loading…</p>
      ) : r.lines_opened === 0 ? (
        <EmptyState>No credit history yet.</EmptyState>
      ) : (
        <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
          <Item label="Seasons with credit">{r.lines_opened}</Item>
          <Item label="Debts fully repaid">{r.debts_cleared}</Item>
          {typeof late === "number" && <Item label="Repaid late">{late}</Item>}
          <Item label="Defaults">{r.defaults}</Item>
          <Item label="Total borrowed">
            <Amount value={r.borrowed} />
          </Item>
          <Item label="Total repaid, with fees">
            <Amount value={r.repaid} />
          </Item>
          <Item label="Written off">
            <Amount value={r.written_off} />
          </Item>
        </dl>
      )}
      {shareLink && r && r.lines_opened > 0 && (
        <p className="mt-3 text-sm text-ink/70">
          Any lender can check this without a wallet.{" "}
          <Link className="underline" href={`/record/?address=${address}`}>
            Open the page to share
          </Link>
        </p>
      )}
    </Card>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div>
      <dt className="text-ink/70">{label}</dt>
      <dd className="font-semibold text-soil">{children}</dd>
    </div>
  );
}
