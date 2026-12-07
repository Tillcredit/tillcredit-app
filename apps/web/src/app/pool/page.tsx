"use client";

import { toUnits } from "@tillcredit/sdk";
import { useState, type ReactNode } from "react";
import { Amount } from "@/components/Amount";
import { EmptyState } from "@/components/EmptyState";
import { Field, tryParse } from "@/components/Field";
import { PoolStats } from "@/components/PoolStats";
import { Card, StatCard } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { TxButton } from "@/components/TxButton";
import { useBalance, usePoolStats, useShares } from "@/lib/hooks";
import { tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

export default function PoolPage(): ReactNode {
  const { address, signer } = useWallet();
  const stats = usePoolStats();
  const shares = useShares(address);
  const balance = useBalance(address);
  const [deposit, setDeposit] = useState("");
  const [withdraw, setWithdraw] = useState("");

  const s = stats.data;
  const myValue = s && shares.data !== undefined && s.totalShares > 0n ? (shares.data * s.totalAssets) / s.totalShares : undefined;
  const depositUnits = tryParse(() => toUnits(deposit));
  const withdrawUnits = tryParse(() => toUnits(withdraw));
  // Shares to burn for a requested amount, floored like the contract.
  const withdrawShares =
    withdrawUnits !== null && s && s.totalAssets > 0n ? (withdrawUnits * s.totalShares) / s.totalAssets : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Fund the pool</h1>
        <p className="text-ink/70">
          Deposits become pool shares. Shares gain value when farmers repay with interest and lose value if a line is
          written off. You can withdraw any time up to the free funds in the pool; money lent to farmers comes back at
          harvest.
        </p>
      </div>
      <PoolStats />
      <TrustlineGate />
      {!address ? (
        <EmptyState>Connect Freighter to see your position.</EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <StatCard label={`Wallet ${TOKEN_CODE}`}>
              <Amount value={balance.data} />
            </StatCard>
            <StatCard label="Your shares">
              <Amount value={shares.data} code={false} />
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
                    Free in pool now: <Amount value={s.liquid} />
                  </p>
                )}
                {signer && (
                  <TxButton
                    label="Withdraw"
                    disabled={withdrawShares === null || withdrawShares <= 0n || withdrawShares > (shares.data ?? 0n)}
                    run={() => tc.pool.withdraw(signer, withdrawShares ?? 0n)}
                    onDone={() => setWithdraw("")}
                  />
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
