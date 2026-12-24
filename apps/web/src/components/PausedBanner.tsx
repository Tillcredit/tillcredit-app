"use client";

import type { ReactNode } from "react";
import { usePaused } from "@/lib/hooks";

/** Site-wide notice while the pool is paused. Says what still works, so nobody panics. */
export function PausedBanner(): ReactNode {
  const paused = usePaused();
  if (paused.data !== true) return null;
  return (
    <div role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      The cooperative has paused new deposits and purchases. Withdrawals, repayments and harvest payouts still work.
    </div>
  );
}
