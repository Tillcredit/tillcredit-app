"use client";

import { useState, type ReactNode } from "react";
import { useLang } from "@/lib/lang";
import { tc } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";
import { Field, tryParse } from "./Field";
import { LangSwitch } from "./LangSwitch";
import { Card } from "./StatCard";
import { TxButton } from "./TxButton";

/** Lets a farmer confirm or dispute the weight recorded for them, before the buyer pays. */
export function DeliverySignature({ lotId, recorded, signed }: { lotId: bigint; recorded: bigint; signed: bigint | null }): ReactNode {
  const { signer } = useWallet();
  const { lang, t } = useLang();
  const [kg, setKg] = useState("");
  const mine = tryParse(() => BigInt(kg.trim() || "x"));
  if (!signer) return null;
  return (
    <Card title={t.weightTitle}>
      <div className="flex flex-col gap-3" lang={lang}>
        <LangSwitch />
        <p>
          <strong>{t.recorded(recorded.toLocaleString())}</strong>{" "}
          {signed !== null && (signed === recorded ? t.agreed : t.youSaid(signed.toLocaleString()))}
        </p>
        {signed !== recorded && (
          <TxButton label={t.yes} run={() => tc.settlement.signDelivery(signer, lotId, recorded)} />
        )}
        <div className="flex flex-wrap items-end gap-2">
          <Field label={t.no} value={kg} onChange={setKg} placeholder="900" />
          <TxButton
            label={t.dispute}
            disabled={mine === null || mine < 0n || mine === recorded}
            run={() => tc.settlement.signDelivery(signer, lotId, mine ?? 0n)}
          />
        </div>
        <p className="text-xs text-ink/70">{t.buyerSees}</p>
      </div>
    </Card>
  );
}
