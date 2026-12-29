"use client";

import type { ReactNode } from "react";
import { Address } from "@/components/Address";
import { Amount } from "@/components/Amount";
import { DealerQr } from "@/components/DealerQr";
import { EmptyState, Notice } from "@/components/EmptyState";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { useBalance, useIndexer, useIsDealer } from "@/lib/hooks";
import { config, tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

export default function DealerPage(): ReactNode {
  const { address } = useWallet();
  const approved = useIsDealer(address);
  const balance = useBalance(address);
  const sales = useIndexer("dealer-sales", (i) => i.dealerRedemptions(address ?? ""), [address]);
  const total = sales.data?.reduce((acc, r) => acc + BigInt(r.amount), 0n);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Agro-dealer</h1>
        <p className="text-ink/70">
          When a farmer buys from you on credit, the pool pays you in {TOKEN_CODE} straight away. Give the farmer the
          goods and a receipt; the receipt&apos;s hash is stored with the payment. You can cash out through any Stellar
          anchor that supports the stablecoin.
        </p>
      </div>
      <TrustlineGate />
      {!address ? (
        <EmptyState>Connect Freighter to see payments to your shop.</EmptyState>
      ) : (
        <>
          {approved.data === false && (
            <Notice tone="warn">
              This address is not an approved dealer. Ask your cooperative to approve{" "}
              <span className="font-mono text-xs">{address}</span>.
            </Notice>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <StatCard label="Status">{approved.data ? "Approved" : approved.isLoading ? "…" : "Not approved"}</StatCard>
            <StatCard label={`Wallet ${TOKEN_CODE}`}>
              <Amount value={balance.data} />
            </StatCard>
            <StatCard label="Paid to you by the pool">
              {sales.data ? <Amount value={total} /> : "—"}
            </StatCard>
          </div>
          {approved.data && <DealerQr dealer={address} />}
          <Card title="Credit sales">
            {!tc.indexer || sales.data === null ? (
              <EmptyState>
                Sales history needs the indexer, which is not reachable right now. Every payment is still visible on the{" "}
                <a className="underline" href={`${config.explorerUrl}/account/${address}`} target="_blank" rel="noreferrer">
                  block explorer
                </a>
                .
              </EmptyState>
            ) : sales.data === undefined ? (
              <p className="text-ink/60">Loading…</p>
            ) : sales.data.length === 0 ? (
              <EmptyState>No credit sales yet.</EmptyState>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-ink/50">
                  <tr>
                    <th className="py-1">Date</th>
                    <th>Farmer</th>
                    <th>Receipt hash</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soil/10">
                  {sales.data.map((r) => (
                    <tr key={r.event_id}>
                      <td className="py-2">{new Date(r.at).toLocaleDateString()}</td>
                      <td>
                        <Address value={r.farmer} />
                      </td>
                      <td className="font-mono text-xs">{r.invoice.slice(0, 12)}…</td>
                      <td className="text-right">
                        <Amount value={r.amount} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
