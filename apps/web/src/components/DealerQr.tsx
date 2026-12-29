"use client";

import { fromUnits, toUnits } from "@tillcredit/sdk";
import { QRCodeSVG } from "qrcode.react";
import { useState, type ReactNode } from "react";
import { TOKEN_CODE } from "@/lib/sdk";
import { Field, tryParse } from "./Field";
import { Card } from "./StatCard";

/** A code the farmer scans, so nobody has to type a 56-character address. */
export function DealerQr({ dealer }: { dealer: string }): ReactNode {
  const [amount, setAmount] = useState("");
  const units = tryParse(() => toUnits(amount));
  const url = new URL("../farmer/", window.location.href);
  url.searchParams.set("dealer", dealer);
  if (units !== null && units > 0n) url.searchParams.set("amount", fromUnits(units, 0).replace(/,/g, ""));
  return (
    <Card title="Let the farmer scan this">
      <div className="flex flex-wrap items-center gap-5">
        <QRCodeSVG value={url.href} size={176} marginSize={2} title="Payment link for this shop" />
        <div className="flex max-w-sm flex-col gap-2">
          <Field label={`Price (${TOKEN_CODE})`} value={amount} onChange={setAmount} placeholder="50" hint="Optional. Fills in the amount for the farmer." />
          <p className="text-sm text-ink/70">
            It opens the farmer&apos;s page with your shop filled in. The farmer still checks and signs the payment.
          </p>
          <a className="break-all text-xs underline" href={url.href}>
            Open the link
          </a>
        </div>
      </div>
    </Card>
  );
}
