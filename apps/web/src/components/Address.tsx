import type { ReactNode } from "react";
import { config } from "@/lib/sdk";

export function short(a: string): string {
  return `${a.slice(0, 4)}…${a.slice(-4)}`;
}

export function Address({ value }: { value: string }): ReactNode {
  const kind = value.startsWith("C") ? "contract" : "account";
  return (
    <a
      className="font-mono text-soil underline decoration-soil/30 hover:decoration-soil"
      href={`${config.explorerUrl}/${kind}/${value}`}
      target="_blank"
      rel="noreferrer"
      title={value}
    >
      {short(value)}
    </a>
  );
}
