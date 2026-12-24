"use client";

import { fromUnits, type Lot } from "@tillcredit/sdk";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LotSummary } from "@/lib/hooks";
import { Address } from "./Address";
import { EmptyState } from "./EmptyState";

const tone: Record<Lot["status"], string> = {
  Open: "bg-sky-100 text-sky-900",
  Paid: "bg-amber-100 text-amber-900",
  Settled: "bg-emerald-100 text-emerald-900",
  Cancelled: "bg-zinc-200 text-zinc-700",
};

export function StatusBadge({ status }: { status: Lot["status"] }): ReactNode {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${tone[status]}`}>{status}</span>;
}

export function LotTable({ lots, empty }: { lots: LotSummary[] | undefined; empty: string }): ReactNode {
  if (!lots) return <p className="text-ink/60">Loading…</p>;
  if (lots.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-ink/50">
        <tr>
          <th className="py-1">Lot</th>
          <th>Crop</th>
          <th>Buyer</th>
          <th className="text-right">Kg</th>
          <th className="text-right">Price / kg</th>
          <th className="text-right">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-soil/10">
        {lots.map((l) => (
          <tr key={l.id.toString()}>
            <td className="py-2">
              <Link className="text-soil underline" href={`/lot/?id=${l.id.toString()}`}>
                #{l.id.toString()}
              </Link>
            </td>
            <td className="capitalize">{l.crop}</td>
            <td>
              <Address value={l.buyer} />
            </td>
            <td className="text-right tabular-nums">{l.total_kg.toLocaleString()}</td>
            <td className="text-right tabular-nums">{fromUnits(l.price_per_kg, 2)}</td>
            <td className="text-right">
              <StatusBadge status={l.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
