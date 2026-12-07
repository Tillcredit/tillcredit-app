import type { ReactNode } from "react";

export function EmptyState({ children }: { children: ReactNode }): ReactNode {
  return <p className="rounded-md border border-dashed border-soil/25 p-4 text-sm text-ink/70">{children}</p>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn"; children: ReactNode }): ReactNode {
  const cls = tone === "warn" ? "bg-amber-50 text-amber-900 border-amber-200" : "bg-soil/5 text-ink border-soil/15";
  return <div className={`rounded-md border p-3 text-sm ${cls}`}>{children}</div>;
}
