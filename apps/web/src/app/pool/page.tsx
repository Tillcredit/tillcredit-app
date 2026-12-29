"use client";

import { toUnits } from "@tillcredit/sdk";
import { useState, type ReactNode } from "react";
import { Amount } from "@/components/Amount";
import { EmptyState } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { PoolStats } from "@/components/PoolStats";
import { Safeguards } from "@/components/Safeguards";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { TxButton } from "@/components/TxButton";
import { WithdrawalQueue } from "@/components/WithdrawalQueue";
import { useBalance, usePoolStats, useShares, useWithdrawalQueue } from "@/lib/hooks";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

export default function PoolPage(): ReactNode {
  const { address, signer } = useWallet();
  const stats = usePoolStats();
  const shares = useShares(address);
  const balance = useBalance(address);
  const queue = useWithdrawalQueue();
  const [deposit, setDeposit] = useState("");
  const [withdraw, setWithdraw] = useState("");

  const s = stats.data;
  const worth = (n: bigint): bigint => (s && s.totalShares > 0n ? (n * s.totalAssets) / s.totalShares : 0n);
  const mine = (queue.data?.tickets ?? []).filter((t) => t.funder === address).reduce((n, t) => n + t.shares, 0n);
  const myShares = shares.data !== undefined ? shares.data + mine : undefined;
  const myValue = s && myShares !== undefined ? worth(myShares) : undefined;
  const free = queue.data?.available ?? s?.liquid;
  const depositUnits = tryParse(() => toUnits(deposit));
  const withdrawUnits = tryParse(() => toUnits(withdraw));
  // Shares to burn for a requested amount, floored like the contract.
  const withdrawShares =
    withdrawUnits !== null && s && s.totalAssets > 0n ? (withdrawUnits * s.totalShares) / s.totalAssets : null;

  const canQueue = queue.data?.supported === true;
  // More than the pool can pay now: offer a place in line instead of a failing transaction.
  const mustWait = canQueue && withdrawUnits !== null && free !== undefined && withdrawUnits > free;
  const badWithdraw = withdrawShares === null || withdrawShares <= 0n || withdrawShares > (shares.data ?? 0n);
  // In line there is no liquid limit to stay under, so round up: asking for 40 should not show 39.9999999.
  const queueShares =
    withdrawShares !== null && shares.data !== undefined && withdrawShares < shares.data ? withdrawShares + 1n : withdrawShares;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Fund the pool</h1>
        <p className="text-ink/70">
          Deposits become pool shares. Shares gain value when farmers repay with interest and lose value if a line is
          written off. You can withdraw any time up to the free funds in the pool; money lent to farmers comes back at
          harvest{canQueue ? ", and you can wait in line for it" : ""}.
        </p>
      </div>
      <PoolStats />
      <Safeguards />
      <TrustlineGate />
      {s && <WithdrawalQueue worth={worth} liquid={s.liquid} />}
      {!address ? (
        <EmptyState>Connect Freighter to see your position.</EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <StatCard label={`Wallet ${TOKEN_CODE}`}>
              <Amount value={balance.data} />
            </StatCard>
            <StatCard label="Your shares">
              <Amount value={myShares} code={false} />
              {mine > 0n && (
                <p className="text-xs text-ink/60">
                  <Amount value={mine} code={false} /> waiting to withdraw
                </p>
              )}
            </StatCard>
            <StatCard label="Your position is worth">
              <Amount value={myValue} />
            </StatCard>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Deposit">
              <div className="flex flex-col gap-3">
                <Field label={`Amount (${TOKEN_CODE})`} value={deposit} onChange={setDeposit} placeholder="100" />
                {signer && (
                  <TxButton
                    label="Deposit"
                    disabled={depositUnits === null || depositUnits <= 0n}
                    run={() => tc.pool.deposit(signer, depositUnits ?? 0n)}
                    onDone={() => setDeposit("")}
                  />
                )}
              </div>
            </Card>
            <Card title="Withdraw">
              <div className="flex flex-col gap-3">
                <Field
                  label={`Amount (${TOKEN_CODE})`}
                  value={withdraw}
                  onChange={setWithdraw}
                  placeholder="50"
                />
                {s && (
                  <p className="-mt-2 text-xs text-ink/50">
                    Free in pool now: <Amount value={free} />
                  </p>
                )}
                {mustWait && (
                  <p className="text-sm text-ink/70">
                    That is more than is free. Wait in line and you are paid first as farmers repay, at the share price
                    of that day. You can cancel any time.
                  </p>
                )}
                {signer &&
                  (mustWait ? (
                    <TxButton
                      key="queue"
                      label="Wait in line"
                      disabled={badWithdraw}
                      run={() => tc.pool.requestWithdrawal(signer, queueShares ?? 0n)}
                      onDone={() => setWithdraw("")}
                    />
                  ) : (
                    <TxButton
                      key="withdraw"
                      label="Withdraw"
                      disabled={badWithdraw}
                      run={() => tc.pool.withdraw(signer, withdrawShares ?? 0n)}
                      onDone={() => setWithdraw("")}
                    />
                  ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
