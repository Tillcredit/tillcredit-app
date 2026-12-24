"use client";

import { bpsToPercent, creditSummary, invoiceHash, toUnits } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Address } from "@/components/Address";
import { Amount } from "@/components/Amount";
import { CreditRecordCard } from "@/components/CreditRecordCard";
import { EmptyState, Notice } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { TxButton } from "@/components/TxButton";
import { useBalance, useCreditLine, useHeld, useIndexer, useIsDealer } from "@/lib/hooks";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

function date(unixSeconds: bigint): string {
  return new Date(Number(unixSeconds) * 1000).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export default function FarmerPage(): ReactNode {
  const { address, signer } = useWallet();
  const line = useCreditLine(address);
  const balance = useBalance(address);
  const history = useIndexer("farmer", (i) => i.farmer(address ?? ""), [address]);
  const [dealer, setDealer] = useState("");
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState("");
  const [repay, setRepay] = useState("");
  const held = useHeld(address);
  // Captured once per page view; expiry is a date-level check, so this does not need to tick.
  const [now] = useState(() => Date.now());
  const dealerValid = StrKey.isValidEd25519PublicKey(dealer) || StrKey.isValidContract(dealer);
  const approved = useIsDealer(dealerValid ? dealer : null);
  const units = tryParse(() => toUnits(amount));
  const repayUnits = tryParse(() => toUnits(repay));

  const l = line.data;
  const sum = l ? creditSummary(l) : null;
  const expired = l ? Number(l.expires_at) * 1000 < now : false;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Farmer</h1>
        <p className="text-ink/70">
          Spend your season credit at an approved dealer. The pool pays the dealer for you. What you owe is taken from
          your harvest payment before the rest is sent to you.
        </p>
      </div>
      <TrustlineGate />
      {address && signer && held.data !== undefined && held.data > 0n && (
        <Notice tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <Amount value={held.data} /> from your harvest is waiting for you. It could not be sent before because your
              wallet was not ready to receive {TOKEN_CODE}.
            </span>
            <TxButton label="Collect my money" run={() => tc.settlement.claim(signer, address)} />
          </div>
        </Notice>
      )}
      {!address ? (
        <EmptyState>Connect Freighter to see your credit line.</EmptyState>
      ) : line.isLoading ? (
        <p className="text-ink/60">Loading…</p>
      ) : !l ? (
        <EmptyState>
          You do not have a credit line yet. Your cooperative opens it for you. On testnet you can get a demo line on
          the <Link className="underline" href="/demo/">Try it</Link> page.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Credit left">
              <Amount value={sum?.available} />
            </StatCard>
            <StatCard label="You owe" hint={`${bpsToPercent(l.interest_bps)} fee on each purchase`}>
              <Amount value={sum?.debt} />
            </StatCard>
            <StatCard label="Season limit">
              <Amount value={l.limit} />
            </StatCard>
            <StatCard label="Spend before">{date(l.expires_at)}</StatCard>
          </div>
          <StatCard label={`Wallet ${TOKEN_CODE}`} hint="Harvest payouts arrive here">
            <Amount value={balance.data} />
          </StatCard>

          <Card title="Buy inputs at a dealer">
            {expired ? (
              <Notice tone="warn">This season&apos;s line has expired. Purchases are closed until a new line is opened.</Notice>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Dealer address" value={dealer} onChange={setDealer} placeholder="G…" mono />
                <Field label={`Amount (${TOKEN_CODE})`} value={amount} onChange={setAmount} placeholder="50" />
                <div className="md:col-span-2">
                  <Field
                    label="Receipt"
                    value={receipt}
                    onChange={setReceipt}
                    placeholder="Receipt 0042 — 2 bags NPK 50kg, 1 bag urea"
                    hint="Only a SHA-256 hash of this text is stored on-chain, as proof of the purchase."
                  />
                </div>
                <div className="md:col-span-2">
                  {dealerValid && approved.data === false && (
                    <p className="mb-2 text-sm text-red-700">This address is not an approved dealer.</p>
                  )}
                  {signer && (
                    <TxButton
                      label="Pay dealer from my credit"
                      disabled={!dealerValid || approved.data !== true || units === null || units <= 0n || receipt.trim() === ""}
                      run={async () => tc.voucher.redeem(signer, dealer, units ?? 0n, await invoiceHash(receipt))}
                      onDone={() => {
                        setAmount("");
                        setReceipt("");
                      }}
                    />
                  )}
                </div>
              </div>
            )}
          </Card>

          {sum && sum.debt > 0n && signer && address && (
            <Card title="Repay early">
              <p className="mb-3 text-sm text-ink/70">
                Optional. Your debt is taken from your harvest sale anyway, but you can pay some or all of it now.
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label={`Repay (${TOKEN_CODE})`} value={repay} onChange={setRepay} placeholder="25" />
                <div className="flex items-end">
                  <TxButton
                    label="Repay from my wallet"
                    disabled={
                      repayUnits === null ||
                      repayUnits <= 0n ||
                      repayUnits > sum.debt ||
                      (balance.data !== undefined && repayUnits > balance.data)
                    }
                    run={() => tc.voucher.repay(signer, address, repayUnits ?? 0n)}
                    onDone={() => setRepay("")}
                  />
                </div>
              </div>
            </Card>
          )}
        </>
      )}

      {address && <CreditRecordCard address={address} shareLink />}

      {history.data && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Purchases">
            {history.data.redemptions.length === 0 ? (
              <EmptyState>No purchases yet.</EmptyState>
            ) : (
              <ul className="divide-y divide-soil/10 text-sm">
                {history.data.redemptions.map((r) => (
                  <li key={r.event_id} className="flex justify-between py-2">
                    <span>
                      <Address value={r.dealer} /> · {new Date(r.at).toLocaleDateString()}
                    </span>
                    <Amount value={r.amount} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Harvest payments">
            {history.data.payouts.length === 0 ? (
              <EmptyState>No harvest payments yet.</EmptyState>
            ) : (
              <ul className="divide-y divide-soil/10 text-sm">
                {history.data.payouts.map((p) => (
                  <li key={p.event_id} className="flex flex-col py-2">
                    <span className="flex justify-between">
                      <Link className="underline" href={`/lot/?id=${p.lot_id}`}>
                        Lot {p.lot_id}
                      </Link>
                      <span>
                        received <Amount value={p.paid} />
                      </span>
                    </span>
                    <span className="text-xs text-ink/50">
                      sold <Amount value={p.gross} /> · levy <Amount value={p.levy} /> · repaid <Amount value={p.repaid} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
