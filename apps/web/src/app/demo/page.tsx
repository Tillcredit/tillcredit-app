"use client";

import { accountExists } from "@tillcredit/sdk";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Amount } from "@/components/Amount";
import { Notice } from "@/components/EmptyState";
import { Card } from "@/components/StatCard";
import { TrustlineGate } from "@/components/TrustlineGate";
import { WalletButton } from "@/components/WalletButton";
import { env } from "@/lib/env";
import { useBalance, useCreditLine, useTrustline } from "@/lib/hooks";
import { config, tc, TOKEN_CODE } from "@/lib/sdk";
import { useWallet } from "@/lib/wallet";

function Step({ n, done, title, children }: { n: number; done: boolean; title: string; children: ReactNode }): ReactNode {
  return (
    <li className="flex gap-3">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          done ? "bg-leaf text-soil-dark" : "bg-soil/10 text-soil"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="font-medium">{title}</h3>
        {children}
      </div>
    </li>
  );
}

export default function DemoPage(): ReactNode {
  const { address, wrongNetwork } = useWallet();
  const qc = useQueryClient();
  const exists = useQuery({
    queryKey: ["account", "exists", address],
    queryFn: () => accountExists(config, address ?? ""),
    enabled: address !== null,
  });
  const trust = useTrustline(address);
  const line = useCreditLine(address);
  const balance = useBalance(address);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function friendbot(): Promise<void> {
    if (!address) return;
    setBusy("friendbot");
    setErr(null);
    try {
      const r = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`);
      if (!r.ok && r.status !== 400) throw new Error(`Friendbot returned ${r.status}`);
      await qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function onboard(): Promise<void> {
    if (!address || !tc.indexer) return;
    setBusy("onboard");
    setErr(null);
    try {
      await tc.indexer.onboard(address);
      await qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-soil">Try TillCredit on testnet</h1>
        <p className="text-ink/70">
          About three minutes. You will act as a farmer: get a credit line, buy inputs at a dealer, and see the debt. Test
          tokens only; nothing here has real value.
        </p>
      </div>
      <Card title="Steps">
        <ol className="flex flex-col gap-5">
          <Step n={1} done={address !== null && !wrongNetwork} title="Install Freighter and switch it to Testnet">
            <p className="text-sm text-ink/70">
              Get the browser extension at{" "}
              <a className="underline" href="https://www.freighter.app" target="_blank" rel="noreferrer">
                freighter.app
              </a>
              , create a wallet, then Settings → Network → Testnet.
            </p>
            <div>
              <WalletButton />
            </div>
          </Step>
          <Step n={2} done={exists.data === true} title="Get free testnet XLM">
            {address && exists.data === false && (
              <button
                className="w-fit rounded-md bg-soil px-3 py-1.5 text-sm text-white disabled:opacity-50"
                onClick={() => void friendbot()}
                disabled={busy !== null}
              >
                {busy === "friendbot" ? "Funding…" : "Fund my account with Friendbot"}
              </button>
            )}
          </Step>
          <Step n={3} done={trust.data === true} title={`Allow your account to hold ${TOKEN_CODE}`}>
            {exists.data === true && <TrustlineGate />}
          </Step>
          <Step n={4} done={line.data !== null && line.data !== undefined} title="Get a demo credit line">
            {!tc.indexer ? (
              <Notice tone="warn">The onboarding service is not configured for this build.</Notice>
            ) : (
              trust.data === true &&
              !line.data && (
                <button
                  className="w-fit rounded-md bg-soil px-3 py-1.5 text-sm text-white disabled:opacity-50"
                  onClick={() => void onboard()}
                  disabled={busy !== null}
                >
                  {busy === "onboard" ? "Setting up…" : `Give me 500 ${TOKEN_CODE} and a 300 ${TOKEN_CODE} credit line`}
                </button>
              )
            )}
            {line.data && (
              <p className="text-sm">
                Credit line open: <Amount value={line.data.limit} />. Wallet: <Amount value={balance.data} />.
              </p>
            )}
          </Step>
          <Step n={5} done={(line.data?.drawn ?? 0n) > 0n} title="Buy inputs at the demo dealer">
            {env.NEXT_PUBLIC_DEMO_DEALER && (
              <p className="text-sm text-ink/70">
                Demo dealer address: <span className="break-all font-mono text-xs">{env.NEXT_PUBLIC_DEMO_DEALER}</span>
              </p>
            )}
            <Link className="w-fit rounded-md border border-soil px-3 py-1.5 text-sm text-soil" href="/farmer/">
              Open the farmer page
            </Link>
          </Step>
          <Step n={6} done={false} title="See the rest of the flow">
            <p className="text-sm text-ink/70">
              Use your {TOKEN_CODE} to <Link className="underline" href="/pool/">fund the pool</Link>, or open a{" "}
              <Link className="underline" href="/coop/">harvest lot</Link> to watch a buyer payment repay farmers.
            </p>
          </Step>
        </ol>
        {err && <p className="mt-4 text-sm text-red-700">{err}</p>}
      </Card>
    </div>
  );
}
