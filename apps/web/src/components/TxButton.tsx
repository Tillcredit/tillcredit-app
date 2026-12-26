"use client";

import { txUrl, type TxResult } from "@tillcredit/sdk";
import { useState, type ReactNode } from "react";
import { useTx } from "@/lib/hooks";
import { config } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

/**
 * Button that sends one contract transaction and reports pending, success (with explorer link)
 * or a readable error. Every write in the app goes through this.
 */
export function TxButton<T>({
  label,
  run,
  disabled,
  onDone,
}: {
  label: string;
  run: () => Promise<TxResult<T>>;
  disabled?: boolean;
  onDone?: (r: TxResult<T>) => void;
}): ReactNode {
  const { signer, connect, wrongNetwork } = useWallet();
  const tx = useTx<[], T>(run);
  const [last, setLast] = useState<string | null>(null);

  if (!signer) {
    return (
      <button className="rounded-md border border-soil px-3 py-1.5 text-sm text-soil" onClick={() => void connect()}>
        Connect wallet to {label.toLowerCase()}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        className="rounded-md bg-soil px-3 py-1.5 text-sm font-medium text-white hover:bg-soil-dark disabled:opacity-50"
        disabled={disabled === true || wrongNetwork || tx.isPending}
        onClick={() =>
          tx.mutate([], {
            onSuccess: (r) => {
              setLast(r.hash);
              onDone?.(r);
            },
          })
        }
      >
        {tx.isPending ? "Waiting for signature and ledger…" : label}
      </button>
      {tx.isError && <p className="text-sm text-red-700">{tx.error.message}</p>}
      {last && !tx.isPending && !tx.isError && (
        <a className="text-sm text-soil underline" href={txUrl(config, last)} target="_blank" rel="noreferrer">
          Done — view transaction
        </a>
      )}
    </div>
  );
}
