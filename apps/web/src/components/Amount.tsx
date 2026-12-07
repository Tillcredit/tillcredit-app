import { fromUnits } from "@tillcredit/sdk";
import type { ReactNode } from "react";
import { TOKEN_CODE } from "@/lib/sdk";

/** Render base units as a token amount. Accepts bigint or a decimal string from the indexer. */
export function Amount({ value, code = true }: { value: bigint | string | undefined | null; code?: boolean }): ReactNode {
  if (value === undefined || value === null) return <span className="text-ink/40">—</span>;
  const v = typeof value === "string" ? BigInt(value) : value;
  return (
    <span className="tabular-nums">
      {fromUnits(v)}
      {code && <span className="ml-1 text-ink/50">{TOKEN_CODE}</span>}
    </span>
  );
}
