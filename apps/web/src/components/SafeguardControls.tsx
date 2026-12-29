"use client";

import { fromUnits, toUnits } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import { useState, type ReactNode } from "react";
import { useControls, useReserve } from "@/lib/hooks";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";
import { Address } from "./Address";
import { Amount } from "./Amount";
import { Notice } from "./EmptyState";
import { Field, tryParse } from "./Field";
import { Card } from "./StatCard";
import { TxButton } from "./TxButton";

// Blank is not "no cap", so nobody removes a cap by leaving a box empty.
const cap = (v: string): bigint | null => tryParse(() => toUnits(v));

/** Guardian, lending caps and co-op reserve, for the admin and the guardian. */
export function SafeguardControls({ isAdmin }: { isAdmin: boolean }): ReactNode {
  const { address, signer } = useWallet();
  const controls = useControls().data;
  const reserve = useReserve().data;
  const [guardian, setGuardian] = useState("");
  const [line, setLine] = useState("");
  const [dealer, setDealer] = useState("");
  const [amount, setAmount] = useState("");
  const [min, setMin] = useState("");
  if (!controls || !reserve || !signer) return null;

  const isGuardian = controls.guardian === address;
  const pending = controls.pendingLimits;
  const guardianOk = StrKey.isValidEd25519PublicKey(guardian) || StrKey.isValidContract(guardian);
  const maxLine = cap(line);
  const maxDealer = cap(dealer);
  const amountUnits = tryParse(() => toUnits(amount));
  const minPct = min.trim() === "" ? NaN : Number(min);
  const badAmount = amountUnits === null || amountUnits <= 0n;

  return (
    <Card title="Safeguards">
      <div className="flex flex-col gap-5">
        <p className="text-sm text-ink/70">
          These limit what the cooperative can do, so funders do not have to trust it alone. They are shown on the Fund
          page.
        </p>

        {pending && (
          <Notice>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Looser caps are waiting for the guardian: {show(pending.max_line)} per farmer,{" "}
                {show(pending.max_dealer_window)} per dealer in 30 days.
              </span>
              {isGuardian && <TxButton label="Confirm these caps" run={() => tc.voucher.confirmLimits(signer, pending)} />}
            </div>
          </Notice>
        )}

        <div className="flex flex-col gap-2">
          <h3 className="font-medium">Guardian</h3>
          <p className="text-sm">
            Now: {controls.guardian ? <Address value={controls.guardian} /> : "nobody"}. The guardian confirms new dealers
            and looser caps. Once set, only they can hand the role to someone else.
          </p>
          {(isAdmin || isGuardian) && (
            <>
              <Field label="Guardian address" value={guardian} onChange={setGuardian} placeholder="G…" mono />
              {isAdmin && (
                <TxButton label="Propose guardian" disabled={!guardianOk} run={() => tc.voucher.proposeGuardian(signer, guardian)} />
              )}
              {isGuardian && (
                <TxButton label="Hand over to them" disabled={!guardianOk} run={() => tc.voucher.confirmGuardian(signer, guardian)} />
              )}
            </>
          )}
          {!controls.guardian && !isAdmin && address && (
            <TxButton label="Accept: I was named guardian" run={() => tc.voucher.confirmGuardian(signer, address)} />
          )}
        </div>

        {isAdmin && (
          <>
            <div className="grid gap-2 md:grid-cols-2">
              <Field label={`Most per farmer (${TOKEN_CODE})`} value={line} onChange={setLine} placeholder="0 for no cap" hint={`Now: ${show(controls.limits.max_line)}`} />
              <Field label={`Most per dealer in 30 days (${TOKEN_CODE})`} value={dealer} onChange={setDealer} placeholder="0 for no cap" hint={`Now: ${show(controls.limits.max_dealer_window)}`} />
              <TxButton
                label="Set both caps"
                disabled={maxLine === null || maxDealer === null}
                run={() => tc.voucher.setLimits(signer, { max_line: maxLine ?? 0n, max_dealer_window: maxDealer ?? 0n })}
              />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Field label={`Reserve (${TOKEN_CODE})`} value={amount} onChange={setAmount} placeholder="500" />
                <p className="text-xs text-ink/70">
                  Now: <Amount value={reserve.amount} />. It can be taken back only while nothing is lent out.
                </p>
                <div className="flex flex-wrap gap-2">
                  <TxButton label="Add to reserve" disabled={badAmount} run={() => tc.pool.addReserve(signer, amountUnits ?? 0n)} onDone={() => setAmount("")} />
                  <TxButton label="Take back" disabled={badAmount || (amountUnits ?? 0n) > reserve.amount} run={() => tc.pool.removeReserve(signer, amountUnits ?? 0n)} onDone={() => setAmount("")} />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Field label="Minimum reserve, % of what is lent" value={min} onChange={setMin} placeholder="10" hint={`Now: ${reserve.minBps / 100}%`} />
                <TxButton
                  label="Set minimum"
                  disabled={!(minPct >= 0 && minPct <= 100)}
                  run={() => tc.pool.setMinReserve(signer, Math.round(minPct * 100))}
                  onDone={() => setMin("")}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

function show(v: bigint): string {
  return v > 0n ? `${fromUnits(v)} ${TOKEN_CODE}` : "no cap";
}
