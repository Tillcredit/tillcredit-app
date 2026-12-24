"use client";

import { contractUrl } from "@tillcredit/sdk";
import { StrKey } from "@stellar/stellar-sdk";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { CreditRecordCard } from "@/components/CreditRecordCard";
import { EmptyState } from "@/components/EmptyState";
import { Field } from "@/components/Field";
import { config } from "@/lib/sdk";

const isAddr = (a: string): boolean => StrKey.isValidEd25519PublicKey(a) || StrKey.isValidContract(a);

function RecordView(): ReactNode {
  const params = useSearchParams();
  const [address, setAddress] = useState(params.get("address") ?? "");
  const value = address.trim();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Credit history</h1>
        <p className="text-ink/70">
          Every season a farmer borrows and repays is recorded by the{" "}
          <a
            className="underline"
            href={contractUrl(config, config.contracts.inputVoucher)}
            target="_blank"
            rel="noreferrer"
          >
            input-voucher contract
          </a>
          . The numbers change only when a credit line is opened, spent, repaid or written off, so a farmer can show them to
          another lender. No wallet is needed to read them.
        </p>
      </div>
      <Field label="Farmer address" value={address} onChange={setAddress} placeholder="G…" mono />
      {isAddr(value) ? (
        <CreditRecordCard address={value} />
      ) : (
        <EmptyState>{value === "" ? "Enter a farmer address." : "This is not a Stellar address."}</EmptyState>
      )}
    </div>
  );
}

export default function RecordPage(): ReactNode {
  return (
    <Suspense fallback={<p className="text-ink/70">Loading…</p>}>
      <RecordView />
    </Suspense>
  );
}
