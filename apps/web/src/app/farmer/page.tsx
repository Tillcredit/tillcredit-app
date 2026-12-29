"use client";

import { bpsToPercent, creditSummary, invoiceHash, toUnits } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Address } from "@/components/Address";
import { Amount } from "@/components/Amount";
import { CreditRecordCard } from "@/components/CreditRecordCard";
import { EmptyState, Notice } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { LangSwitch } from "@/components/LangSwitch";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { TxButton } from "@/components/TxButton";
import { useBalance, useCreditLine, useDueAt, useHeld, useIndexer, useIsDealer } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { useLang } from "@/lib/lang";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

function FarmerView(): ReactNode {
  const params = useSearchParams(); // ?dealer= and ?amount= come from the dealer's QR code
  const { lang, t } = useLang();
  const locale = lang === "sw" ? "sw" : undefined;
  const { address, signer } = useWallet();
  const line = useCreditLine(address);
  const balance = useBalance(address);
  const history = useIndexer("farmer", (i) => i.farmer(address ?? ""), [address]);
  const [dealer, setDealer] = useState(() => params.get("dealer") ?? "");
  const [amount, setAmount] = useState(() => params.get("amount") ?? "");
  const [receipt, setReceipt] = useState("");
  const [repay, setRepay] = useState("");
  const held = useHeld(address);
  const due = useDueAt(address).data ?? null;
  // Captured once per page view; expiry is a date-level check, so this does not need to tick.
  const [now] = useState(() => Date.now());
  const dealerValid = StrKey.isValidEd25519PublicKey(dealer) || StrKey.isValidContract(dealer);
  const approved = useIsDealer(dealerValid ? dealer : null);
  const units = tryParse(() => toUnits(amount));
  const repayUnits = tryParse(() => toUnits(repay));

  const l = line.data;
  const sum = l ? creditSummary(l) : null;
  const expired = l ? Number(l.expires_at) * 1000 < now : false;

  const overdue = due !== null && (sum?.debt ?? 0n) > 0n && Number(due) * 1000 < now;

  return (
    <div className="flex flex-col gap-6" lang={lang}>
      <LangSwitch />
      <div>
        <h1 className="text-2xl font-bold text-soil">{t.title}</h1>
        <p className="text-ink/70">
          {t.intro}
        </p>
      </div>
      <TrustlineGate />
      {address && signer && held.data !== undefined && held.data > 0n && (
        <Notice tone="warn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {t.heldBefore} <Amount value={held.data} />. {t.heldAfter}
            </span>
            <TxButton label={t.collect} run={() => tc.settlement.claim(signer, address)} />
          </div>
        </Notice>
      )}
      {!address ? (
        <EmptyState>{t.connect}</EmptyState>
      ) : line.isLoading ? (
        <p className="text-ink/60">{t.loading}</p>
      ) : !l ? (
        <EmptyState>
          {t.noLine} <Link className="underline" href="/demo/">{t.tryIt}</Link>
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label={t.creditLeft}>
              <Amount value={sum?.available} />
            </StatCard>
            <StatCard label={t.youOwe} hint={t.feeHint(bpsToPercent(l.interest_bps))}>
              <Amount value={sum?.debt} />
            </StatCard>
            <StatCard label={t.limit}>
              <Amount value={l.limit} />
            </StatCard>
            <StatCard label={t.spendBefore}>{formatDate(l.expires_at, locale)}</StatCard>
            {due !== null && (sum?.debt ?? 0n) > 0n && (
              <StatCard label={t.repayBy} hint={t.repayByHint}>
                {formatDate(due, locale)}
              </StatCard>
            )}
          </div>
          {overdue && <Notice tone="warn">{t.overdue}</Notice>}
          <StatCard label={`${t.wallet} ${TOKEN_CODE}`} hint={t.walletHint}>
            <Amount value={balance.data} />
          </StatCard>

          <Card title={t.buy}>
            {expired ? (
              <Notice tone="warn">{t.expired}</Notice>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {params.get("dealer") && dealer === params.get("dealer") && (
                  <div className="md:col-span-2">
                    <Notice>{t.fromLink}</Notice>
                  </div>
                )}
                <Field label={t.dealer} value={dealer} onChange={setDealer} placeholder="G…" mono />
                <Field label={`${t.amount} (${TOKEN_CODE})`} value={amount} onChange={setAmount} placeholder="50" />
                <div className="md:col-span-2">
                  <Field
                    label={t.receipt}
                    value={receipt}
                    onChange={setReceipt}
                    placeholder={t.receiptExample}
                    hint={t.receiptHint}
                  />
                </div>
                <div className="md:col-span-2">
                  {dealerValid && approved.data === false && (
                    <p className="mb-2 text-sm text-red-700">{t.notDealer}</p>
                  )}
                  {signer && (
                    <TxButton
                      label={t.pay}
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
            <Card title={t.repayEarly}>
              <p className="mb-3 text-sm text-ink/70">
                {t.repayEarlyText}
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label={`${t.repay} (${TOKEN_CODE})`} value={repay} onChange={setRepay} placeholder="25" />
                <div className="flex items-end">
                  <TxButton
                    label={t.repayButton}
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
          <Card title={t.purchases}>
            {history.data.redemptions.length === 0 ? (
              <EmptyState>{t.noPurchases}</EmptyState>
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
          <Card title={t.payments}>
            {history.data.payouts.length === 0 ? (
              <EmptyState>{t.noPayments}</EmptyState>
            ) : (
              <ul className="divide-y divide-soil/10 text-sm">
                {history.data.payouts.map((p) => (
                  <li key={p.event_id} className="flex flex-col py-2">
                    <span className="flex justify-between">
                      <Link className="underline" href={`/lot/?id=${p.lot_id}`}>
                        {t.lot} {p.lot_id}
                      </Link>
                      <span>
                        {t.received} <Amount value={p.paid} />
                      </span>
                    </span>
                    <span className="text-xs text-ink/50">
                      {t.sold} <Amount value={p.gross} /> · {t.levy} <Amount value={p.levy} /> · {t.repaid} <Amount value={p.repaid} />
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

export default function FarmerPage(): ReactNode {
  return (
    <Suspense fallback={null}>
      <FarmerView />
    </Suspense>
  );
}
