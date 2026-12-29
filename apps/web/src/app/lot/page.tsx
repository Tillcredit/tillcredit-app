"use client";

import { applyBps, fromUnits, MAX_BATCH } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Address } from "@/components/Address";
import { Amount } from "@/components/Amount";
import { EmptyState, Notice } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { DeliverySignature } from "@/components/DeliverySignature";
import { StatusBadge } from "@/components/LotTable";
import { PayoutsCsvButton } from "@/components/PayoutsCsvButton";
import { SettlementProgress } from "@/components/SettlementProgress";
import { Card, StatCard } from "@/components/StatCard";
import { TxButton } from "@/components/TxButton";
import { useOperator, useDeliveries, useIndexer, useLot, useSignatures } from "@/lib/hooks";
import { tc } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

function LotView(): ReactNode {
  const params = useSearchParams();
  const id = tryParse(() => BigInt(params.get("id") ?? ""));
  const { address, signer } = useWallet();
  const lot = useLot(id);
  const deliveries = useDeliveries(id);
  const signatures = useSignatures(id).data ?? null;
  const operator = useOperator("settlement");
  const detail = useIndexer("lot", (i) => i.lot(id ?? 0n), [id?.toString()]);
  const [farmer, setFarmer] = useState("");
  const [kg, setKg] = useState("");
  const kgN = tryParse(() => {
    const v = BigInt(kg);
    if (v <= 0n) throw new Error("kg");
    return v;
  });

  if (id === null) return <EmptyState>No lot id in the address. Open a lot from the Cooperative page.</EmptyState>;
  if (lot.isError) return <EmptyState>Lot #{id.toString()} was not found.</EmptyState>;
  const l = lot.data;
  if (!l) return <p className="text-ink/60">Loading…</p>;

  const isOperator = address !== null && operator.data === address;
  const isBuyer = address === l.buyer;
  const total = l.total_kg * l.price_per_kg;
  const rows = deliveries.data ?? [];
  const mine = rows.findIndex((d) => d.farmer === address);
  const disputed = rows.filter((d, i) => {
    const s = signatures?.[i];
    return typeof s === "bigint" && s !== d.kg;
  });
  const signedCount = signatures?.filter((s) => s !== null).length ?? 0;
  const unpaid = l.status === "Paid" ? rows.length - l.cursor : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-soil">
          Lot #{l.id.toString()} · <span className="capitalize">{l.crop}</span>
        </h1>
        <StatusBadge status={l.status} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Buyer">
          <Address value={l.buyer} />
        </StatCard>
        <StatCard label="Price per kg">
          <Amount value={l.price_per_kg} />
        </StatCard>
        <StatCard label="Delivered">{l.total_kg.toLocaleString()} kg</StatCard>
        <StatCard label="Lot value">
          <Amount value={total} />
        </StatCard>
      </div>

      <SettlementProgress lot={l} farmers={rows.length} />
      <PayoutsCsvButton lot={l} deliveries={rows} payouts={detail.data?.payouts ?? null} />

      {l.status === "Open" && disputed.length > 0 && (
        <Notice tone="warn">
          {disputed.length === 1 ? "One farmer says" : `${disputed.length} farmers say`} their weight is wrong. Settle this
          with the cooperative before the lot is paid: weights cannot change afterwards.
        </Notice>
      )}
      {l.status === "Open" && signer && signatures && mine >= 0 && (
        <DeliverySignature key={rows[mine]?.kg.toString()} lotId={l.id} recorded={rows[mine]?.kg ?? 0n} signed={signatures[mine] ?? null} />
      )}

      {l.status === "Open" && isBuyer && signer && rows.length > 0 && (
        <Notice>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              You are the buyer. Paying sends <Amount value={total} /> to the settlement contract.
            </span>
            <TxButton label="Pay lot" run={() => tc.settlement.payLot(signer, l.id, total)} />
          </div>
        </Notice>
      )}
      {l.status === "Paid" && signer && (
        <Notice>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              The buyer has paid. {unpaid} farmer{unpaid === 1 ? "" : "s"} still to pay, up to {MAX_BATCH} per transaction.
              Anyone can run this.
            </span>
            <TxButton label="Pay next farmers" run={() => tc.settlement.distribute(signer, l.id)} />
          </div>
        </Notice>
      )}

      {l.status === "Open" && isOperator && signer && (
        <Card title="Record a delivery">
          <div className="grid gap-2 md:grid-cols-3">
            <div className="md:col-span-2">
              <Field label="Farmer address" value={farmer} onChange={setFarmer} placeholder="G…" mono />
            </div>
            <Field label="Kilograms" value={kg} onChange={setKg} placeholder="900" />
            <div className="flex gap-2 md:col-span-3">
              <TxButton
                label="Record delivery"
                disabled={!(StrKey.isValidEd25519PublicKey(farmer) || StrKey.isValidContract(farmer)) || kgN === null}
                run={() => tc.settlement.recordDelivery(signer, l.id, farmer, kgN ?? 0n)}
                onDone={() => {
                  setFarmer("");
                  setKg("");
                }}
              />
              {signatures && (
                <TxButton
                  label="Replace with this weight"
                  disabled={!rows.some((d) => d.farmer === farmer) || kgN === null}
                  run={() => tc.settlement.correctDelivery(signer, l.id, farmer, kgN ?? 0n)}
                  onDone={() => {
                    setFarmer("");
                    setKg("");
                  }}
                />
              )}
              <TxButton label="Cancel lot" run={() => tc.settlement.cancelLot(signer, l.id)} />
            </div>
          </div>
        </Card>
      )}

      <Card title={`Deliveries (${rows.length})`}>
        {signatures && rows.length > 0 && (
          <p className="mb-2 text-sm text-ink/70">
            {signedCount} of {rows.length} farmers signed for their weight.
          </p>
        )}
        {rows.length === 0 ? (
          <EmptyState>No deliveries recorded.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-sm [&_td+td]:pl-3 [&_th+th]:pl-3">
            <thead className="text-left text-ink/50">
              <tr>
                <th className="py-1">Farmer</th>
                <th className="text-right">Kg</th>
                {signatures && <th className="text-right">Farmer says</th>}
                <th className="text-right">Sale</th>
                <th className="text-right">Levy</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soil/10">
              {rows.map((d, i) => {
                const gross = d.kg * l.price_per_kg;
                const paid = l.status === "Settled" || (l.status === "Paid" && i < l.cursor);
                return (
                  <tr key={d.farmer}>
                    <td className="py-2">
                      <Address value={d.farmer} />
                    </td>
                    <td className="text-right tabular-nums">{d.kg.toLocaleString()}</td>
                    {signatures && (
                      <td className={`text-right tabular-nums ${disputed.includes(d) ? "font-semibold text-red-700" : ""}`}>
                        {signatures[i] == null
                          ? "not signed"
                          : disputed.includes(d)
                            ? `${signatures[i]?.toLocaleString()} (disputed)`
                            : "agreed"}
                      </td>
                    )}
                    <td className="text-right">
                      <Amount value={gross} code={false} />
                    </td>
                    <td className="text-right">{fromUnits(applyBps(gross, l.levy_bps))}</td>
                    <td className="text-right">{paid ? "paid" : l.status === "Cancelled" ? "—" : "waiting"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </Card>

      {detail.data && detail.data.payouts.length > 0 && (
        <Card title="Payouts">
          <table className="w-full text-sm">
            <thead className="text-left text-ink/50">
              <tr>
                <th className="py-1">Farmer</th>
                <th className="text-right">Sale</th>
                <th className="text-right">Levy</th>
                <th className="text-right">Repaid to pool</th>
                <th className="text-right">Paid to farmer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soil/10">
              {detail.data.payouts.map((p) => (
                <tr key={p.event_id}>
                  <td className="py-2">
                    <Address value={p.farmer} />
                  </td>
                  <td className="text-right"><Amount value={p.gross} code={false} /></td>
                  <td className="text-right"><Amount value={p.levy} code={false} /></td>
                  <td className="text-right"><Amount value={p.repaid} code={false} /></td>
                  <td className="text-right font-medium"><Amount value={p.paid} code={false} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export default function LotPage(): ReactNode {
  return (
    <Suspense fallback={<p className="text-ink/60">Loading…</p>}>
      <LotView />
    </Suspense>
  );
}
