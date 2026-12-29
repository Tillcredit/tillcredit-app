"use client";

import { bpsToPercent, creditSummary, toUnits } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import { useState, type ReactNode } from "react";
import { Address } from "@/components/Address";
import { Amount } from "@/components/Amount";
import { EmptyState, Notice } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { LotTable } from "@/components/LotTable";
import { SafeguardControls } from "@/components/SafeguardControls";
import { Card } from "@/components/StatCard";
import { TxButton } from "@/components/TxButton";
import { useAdmin, useControls, useCreditLine, useDueAt, useIndexer, useIsDealer, useIsPendingDealer, useLevyBps, useLots, useOperator, useWithdrawalQueue } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

const isAddr = (a: string): boolean => StrKey.isValidEd25519PublicKey(a) || StrKey.isValidContract(a);
const DAY = 86_400n;

export default function CoopPage(): ReactNode {
  const { address, signer } = useWallet();
  const admin = useAdmin();
  const levy = useLevyBps();
  const lots = useLots();
  const dealers = useIndexer("dealers", (i) => i.dealers());
  const lineOperator = useOperator("voucher");
  const lotOperator = useOperator("settlement");
  const isAdmin = address !== null && admin.data === address;
  const opensLines = address !== null && lineOperator.data === address;
  const runsLots = address !== null && lotOperator.data === address;
  // Operators and the queue arrived in the same contract version.
  const canDelegate = useWithdrawalQueue().data?.supported === true;
  const [operator, setOperator] = useState("");

  const [dealer, setDealer] = useState("");
  const dealerOk = useIsDealer(isAddr(dealer) ? dealer : null);

  const dealerPending = useIsPendingDealer(isAddr(dealer) ? dealer : null);
  const guardian = useControls().data?.guardian ?? null;
  const isGuardian = address !== null && guardian === address;

  const [farmer, setFarmer] = useState("");
  const [limit, setLimit] = useState("300");
  const [rate, setRate] = useState("8");
  const [days, setDays] = useState("120");
  const farmerLine = useCreditLine(isAddr(farmer) ? farmer : null);
  const limitUnits = tryParse(() => toUnits(limit));
  const rateBps = tryParse(() => {
    const n = Math.round(Number(rate) * 100);
    if (!Number.isFinite(n) || n < 0 || n > 5_000) throw new Error("rate");
    return n;
  });
  const daysN = tryParse(() => BigInt(days));
  const due = useDueAt(isAddr(farmer) ? farmer : null).data ?? null;
  const [now] = useState(() => BigInt(Math.floor(Date.now() / 1000)));

  const [buyer, setBuyer] = useState("");
  const [crop, setCrop] = useState("maize");
  const [price, setPrice] = useState("0.45");
  const priceUnits = tryParse(() => toUnits(price));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Cooperative</h1>
        <p className="text-ink/70">
          Approve dealers, open season credit lines, and run harvest lots. Coop levy is{" "}
          {levy.data !== undefined ? bpsToPercent(levy.data) : "…"} of each farmer&apos;s sale.
        </p>
      </div>

      {admin.data && (
        <Notice tone={isAdmin || opensLines || runsLots || isGuardian ? "info" : "warn"}>
          {isAdmin ? (
            "You are signed in as the cooperative admin."
          ) : isGuardian ? (
            "You are signed in as the guardian. You confirm new dealers and looser lending caps."
          ) : opensLines || runsLots ? (
            "You are signed in as the field operator. Dealers, fees and write-offs need the admin."
          ) : (
            <>
              Only the cooperative admin (<Address value={admin.data} />) can make changes here. You can still read
              everything. On testnet, use the <a className="underline" href="../demo/">Try it</a> page to get a farmer
              credit line.
            </>
          )}
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Agro-dealers">
          <div className="flex flex-col gap-3">
            <Field label="Dealer address" value={dealer} onChange={setDealer} placeholder="G…" mono />
            {isAddr(dealer) && <p className="text-sm">Status: {dealerOk.data ? "approved" : dealerPending.data ? "waiting for the guardian" : "not approved"}</p>}
            {isAdmin && signer && (
              <div className="flex gap-2">
                <TxButton
                  label={guardian ? "Propose" : "Approve"}
                  disabled={!isAddr(dealer) || dealerOk.data === true || dealerPending.data === true}
                  run={() => tc.voucher.approveDealer(signer, dealer)}
                />
                <TxButton label="Revoke" disabled={!isAddr(dealer) || (dealerOk.data !== true && dealerPending.data !== true)} run={() => tc.voucher.revokeDealer(signer, dealer)} />
              </div>
            )}
            {isGuardian && signer && dealerPending.data === true && (
              <TxButton label="Confirm this dealer" run={() => tc.voucher.confirmDealer(signer, dealer)} />
            )}
            {dealers.data && dealers.data.length > 0 && (
              <ul className="divide-y divide-soil/10 text-sm">
                {dealers.data.map((d) => (
                  <li key={d.address} className="flex justify-between py-1.5">
                    <span>
                      <Address value={d.address} /> {d.approved ? "" : d.pending ? "(waiting for the guardian)" : "(revoked)"}
                    </span>
                    <span>
                      {d.redemptions} sales · <Amount value={d.redeemed_total} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card title="Season credit line">
          <div className="flex flex-col gap-3">
            <Field label="Farmer address" value={farmer} onChange={setFarmer} placeholder="G…" mono />
            {isAddr(farmer) &&
              (farmerLine.data ? (
                <p className="text-sm">
                  Limit <Amount value={farmerLine.data.limit} />, owes <Amount value={creditSummary(farmerLine.data).debt} />
                  {due !== null && creditSummary(farmerLine.data).debt > 0n && <>, due {formatDate(due)}</>}
                </p>
              ) : (
                <p className="text-sm text-ink/60">No line yet.</p>
              ))}
            <div className="grid grid-cols-3 gap-2">
              <Field label={`Limit (${TOKEN_CODE})`} value={limit} onChange={setLimit} />
              <Field label="Fee %" value={rate} onChange={setRate} />
              <Field label="Days" value={days} onChange={setDays} />
            </div>
            {(opensLines || isAdmin) && signer && (
              <div className="flex flex-wrap gap-2">
                {opensLines && <TxButton
                  label="Open credit line"
                  disabled={!isAddr(farmer) || limitUnits === null || rateBps === null || daysN === null || daysN <= 0n}
                  run={() => tc.voucher.openCredit(signer, farmer, limitUnits ?? 0n, rateBps ?? 0, now + (daysN ?? 0n) * DAY)}
                />}
                {isAdmin && <TxButton
                  label="Write off"
                  disabled={!farmerLine.data || creditSummary(farmerLine.data).debt === 0n || (due !== null && due >= now)}
                  run={() => tc.voucher.writeOff(signer, farmer)}
                />}
                {opensLines && due !== null && farmerLine.data && creditSummary(farmerLine.data).debt > 0n && (
                  <TxButton label="Give 30 more days" run={() => tc.voucher.extendDue(signer, farmer, due + 30n * DAY)} />
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {isAdmin && signer && canDelegate && (
        <Card title="Field operator">
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink/70">
              Let another key open credit lines and run lots. It cannot approve dealers, change fees, write off debt or
              take over. While it is set, this work needs that key, not yours. Enter your own address to take it back.
            </p>
            <p className="text-sm">
              Credit lines: {lineOperator.data ? <Address value={lineOperator.data} /> : "…"} · Lots:{" "}
              {lotOperator.data ? <Address value={lotOperator.data} /> : "…"}
            </p>
            <Field label="Operator address" value={operator} onChange={setOperator} placeholder="G…" mono />
            <div className="flex flex-wrap gap-2">
              <TxButton label="Set for credit lines" disabled={!isAddr(operator)} run={() => tc.voucher.setOperator(signer, operator)} />
              <TxButton label="Set for lots" disabled={!isAddr(operator)} run={() => tc.settlement.setOperator(signer, operator)} />
            </div>
          </div>
        </Card>
      )}

      <SafeguardControls isAdmin={isAdmin} />

      <Card title="Harvest lots">
        <div className="flex flex-col gap-4">
          {runsLots && signer && (
            <div className="grid gap-2 md:grid-cols-4">
              <div className="md:col-span-2">
                <Field label="Buyer address" value={buyer} onChange={setBuyer} placeholder="G…" mono />
              </div>
              <Field label="Crop" value={crop} onChange={setCrop} />
              <Field label={`Price per kg (${TOKEN_CODE})`} value={price} onChange={setPrice} />
              <div className="md:col-span-4">
                <TxButton
                  label="Open lot"
                  disabled={!isAddr(buyer) || !/^[A-Za-z0-9_]{1,32}$/.test(crop) || priceUnits === null || priceUnits <= 0n}
                  run={() => tc.settlement.createLot(signer, buyer, crop.toLowerCase(), priceUnits ?? 0n)}
                />
              </div>
            </div>
          )}
          {lots.isError ? (
            <EmptyState>Could not load lots: {lots.error.message}</EmptyState>
          ) : (
            <LotTable lots={lots.data} empty="No lots yet." />
          )}
          <p className="text-xs text-ink/70">Open a lot to record deliveries, cancel it, or pay out farmers after the buyer pays.</p>
        </div>
      </Card>
    </div>
  );
}
