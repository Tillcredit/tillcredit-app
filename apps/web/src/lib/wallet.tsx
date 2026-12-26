"use client";

import {
  getAddress,
  getNetworkDetails,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import type { Signer } from "@tillcredit/sdk";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { env } from "./env";

interface WalletState {
  address: string | null;
  /** Freighter extension detected in this browser. */
  installed: boolean;
  /** Freighter is on a different network than this app. */
  wrongNetwork: boolean;
  connecting: boolean;
  error: string | null;
  signer: Signer | null;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const WalletContext = createContext<WalletState | null>(null);

export const WRONG_NETWORK =
  "Freighter is on another network. Open Freighter, click the network name at the top, and choose Test Net.";

const STORAGE_KEY = "tillcredit.wallet.connected";

export function WalletProvider({ children }: { children: ReactNode }): ReactNode {
  const [address, setAddress] = useState<string | null>(null);
  const [installed, setInstalled] = useState(false);
  const [wrongNetwork, setWrongNetwork] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkNetwork = useCallback(async (): Promise<boolean> => {
    const net = await getNetworkDetails();
    const wrong = !net.error && net.networkPassphrase !== env.NEXT_PUBLIC_NETWORK_PASSPHRASE;
    setWrongNetwork(wrong);
    return wrong;
  }, []);

  // People switch networks in the extension, not here, so look again when they come back.
  useEffect(() => {
    if (!address) return;
    const again = (): void => void checkNetwork();
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [address, checkNetwork]);

  // Restore a previous session without prompting.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const c = await isConnected();
      if (cancelled) return;
      setInstalled(c.isConnected);
      if (!c.isConnected || localStorage.getItem(STORAGE_KEY) !== "1") return;
      const a = await getAddress();
      if (!cancelled && !a.error && a.address) {
        setAddress(a.address);
        await checkNetwork();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkNetwork]);

  const connect = useCallback(async (): Promise<void> => {
    setConnecting(true);
    setError(null);
    try {
      const c = await isConnected();
      setInstalled(c.isConnected);
      if (!c.isConnected) {
        setError("Freighter is not installed. Get it at freighter.app, then reload.");
        return;
      }
      const res = await requestAccess();
      if (res.error) {
        setError(res.error.message ?? "Access was not granted.");
        return;
      }
      setAddress(res.address);
      localStorage.setItem(STORAGE_KEY, "1");
      await checkNetwork();
    } finally {
      setConnecting(false);
    }
  }, [checkNetwork]);

  const disconnect = useCallback((): void => {
    localStorage.removeItem(STORAGE_KEY);
    setAddress(null);
  }, []);

  const signer = useMemo<Signer | null>(() => {
    if (!address) return null;
    return {
      address,
      async signTransaction(xdrEnvelope: string, networkPassphrase: string): Promise<string> {
        if (await checkNetwork()) throw new Error(WRONG_NETWORK);
        const res = await signTransaction(xdrEnvelope, { networkPassphrase, address });
        if (res.error) throw new Error(res.error.message ?? "Signing was cancelled.");
        return res.signedTxXdr;
      },
    };
  }, [address, checkNetwork]);

  const value = useMemo<WalletState>(
    () => ({ address, installed, wrongNetwork, connecting, error, signer, connect, disconnect }),
    [address, installed, wrongNetwork, connecting, error, signer, connect, disconnect],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}
