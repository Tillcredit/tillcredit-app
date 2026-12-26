"use client";

import type { ReactNode } from "react";
import { useWithdrawalQueue } from "@/lib/hooks";
import { tc } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";
import { Address } from "./Address";
import { Amount } from "./Amount";
import { Card } from "./StatCard";
import { TxButton } from "./TxButton";

/** Funders waiting for lent-out money, oldest first. Hidden while nobody waits. */
export function WithdrawalQueue({ worth, liquid }: { worth: (shares: bigint) => bigint; liquid: bigint }): ReactNode {
  const { address, signer } = useWallet();
  const queue = useWithdrawalQueue();
  if (!queue.data || queue.data.shares === 0n) return null;
  const { tickets, shares } = queue.data;
  return (
    <Card title="Waiting to withdraw">
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-ink/70">
          Funders are paid in this order as farmers repay. Their money is not lent out again. Total waiting:{" "}
          <Amount value={worth(shares)} />.
        </p>
        <ol className="divide-y divide-soil/10">
          {tickets.map((t, i) => (
            <li key={t.id.toString()} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {i + 1}. {t.funder === address ? <strong>You</strong> : <Address value={t.funder} />}
              </span>
              <span className="flex items-center gap-3">
                <Amount value={worth(t.shares)} />
                {t.funder === address && signer && (
                  <TxButton label="Cancel" run={() => tc.pool.cancelWithdrawal(signer, t.id)} />
                )}
              </span>
            </li>
          ))}
        </ol>
        {liquid > 0n && signer && (
          <div className="flex flex-wrap items-center gap-3">
            <TxButton label="Pay waiting funders" run={() => tc.pool.processWithdrawals(signer)} />
            <span className="text-ink/60">
              <Amount value={liquid} /> has come in. Anyone can send it on.
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
