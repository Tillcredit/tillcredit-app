"use client";

import {
  balanceOf,
  hasTrustline,
  type CreditLine,
  type CreditRecord,
  type Delivery,
  type IndexedLot,
  type LendingControls,
  type Lot,
  type PoolStats,
  type Reserve,
  type TxResult,
  type WithdrawalTicket,
} from "@tillcredit/sdk";
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { config, tc } from "./sdk";

export const keys = {
  pool: ["pool", "stats"] as const,
  shares: (a: string) => ["pool", "shares", a] as const,
  balance: (a: string) => ["token", "balance", a] as const,
  trustline: (a: string) => ["token", "trustline", a] as const,
  credit: (a: string) => ["voucher", "credit", a] as const,
  record: (a: string) => ["voucher", "record", a] as const,
  held: (a: string) => ["settlement", "held", a] as const,
  paused: ["pool", "paused"] as const,
  dealer: (a: string) => ["voucher", "dealer", a] as const,
  queue: ["pool", "queue"] as const,
  admin: ["voucher", "admin"] as const,
  operator: (c: string) => [c, "operator"] as const,
  levy: ["settlement", "levy"] as const,
  lots: ["settlement", "lots"] as const,
  lot: (id: string) => ["settlement", "lot", id] as const,
  deliveries: (id: string) => ["settlement", "deliveries", id] as const,
  due: (a: string) => ["voucher", "due", a] as const,
  late: (a: string) => ["voucher", "late", a] as const,
  controls: ["voucher", "controls"] as const,
  pending: (a: string) => ["voucher", "pending", a] as const,
  reserve: ["pool", "reserve"] as const,
  signatures: (id: string) => ["settlement", "signatures", id] as const,
  idx: ["indexer"] as const,
};

const enabled = (a: string | null | undefined): a is string => typeof a === "string" && a.length > 0;

export function usePoolStats(): UseQueryResult<PoolStats> {
  return useQuery({ queryKey: keys.pool, queryFn: () => tc.pool.stats(), refetchInterval: 15_000 });
}

export function useShares(address: string | null): UseQueryResult<bigint> {
  return useQuery({
    queryKey: keys.shares(address ?? ""),
    queryFn: () => tc.pool.sharesOf(address ?? ""),
    enabled: enabled(address),
  });
}

export function useBalance(address: string | null): UseQueryResult<bigint> {
  return useQuery({
    queryKey: keys.balance(address ?? ""),
    queryFn: () => balanceOf(config, address ?? ""),
    enabled: enabled(address),
  });
}

export function useTrustline(address: string | null): UseQueryResult<boolean> {
  return useQuery({
    queryKey: keys.trustline(address ?? ""),
    queryFn: () => hasTrustline(config, address ?? ""),
    enabled: enabled(address),
  });
}

export function useCreditLine(address: string | null): UseQueryResult<CreditLine | null> {
  return useQuery({
    queryKey: keys.credit(address ?? ""),
    queryFn: () => tc.voucher.creditLine(address ?? ""),
    enabled: enabled(address),
  });
}

/** Lifetime credit history, straight from the contract. */
export function useCreditRecord(address: string | null): UseQueryResult<CreditRecord> {
  return useQuery({
    queryKey: keys.record(address ?? ""),
    queryFn: () => tc.voucher.creditRecord(address ?? ""),
    enabled: enabled(address),
  });
}

/** Money the settlement contract keeps for an account whose payout failed. */
export function useHeld(address: string | null): UseQueryResult<bigint> {
  return useQuery({
    queryKey: keys.held(address ?? ""),
    queryFn: () => tc.settlement.held(address ?? ""),
    enabled: enabled(address),
  });
}

export function usePaused(): UseQueryResult<boolean> {
  return useQuery({ queryKey: keys.paused, queryFn: () => tc.pool.paused(), refetchInterval: 60_000 });
}

export function useIsDealer(address: string | null): UseQueryResult<boolean> {
  return useQuery({
    queryKey: keys.dealer(address ?? ""),
    queryFn: () => tc.voucher.isDealer(address ?? ""),
    enabled: enabled(address),
  });
}

export function useAdmin(): UseQueryResult<string> {
  return useQuery({ queryKey: keys.admin, queryFn: () => tc.voucher.admin(), staleTime: Infinity });
}

/** The key that opens credit lines (`voucher`) or runs lots (`settlement`). */
export function useOperator(contract: "voucher" | "settlement"): UseQueryResult<string> {
  return useQuery({ queryKey: keys.operator(contract), queryFn: () => tc[contract].operator(), staleTime: 60_000 });
}

export interface QueueState {
  /** Free to withdraw right now. */
  available: bigint;
  /** False while the deployed pool is older than v0.3.0 and has no queue. */
  supported: boolean;
  /** All shares waiting, including any past the first 50 tickets. */
  shares: bigint;
  tickets: WithdrawalTicket[];
}

export function useWithdrawalQueue(): UseQueryResult<QueueState> {
  return useQuery({
    queryKey: keys.queue,
    queryFn: async () => {
      const [available, queue] = await Promise.all([tc.pool.available(), tc.pool.withdrawalQueue()]);
      if (!queue) return { available, supported: false, shares: 0n, tickets: [] };
      return { available, supported: true, shares: queue.shares, tickets: await tc.pool.waiting(queue) };
    },
    refetchInterval: 15_000,
  });
}

export function useLevyBps(): UseQueryResult<number> {
  return useQuery({ queryKey: keys.levy, queryFn: () => tc.settlement.levyBps() });
}

/** The lot fields that both the indexer and the chain can provide. */
export type LotSummary = Pick<Lot, "id" | "buyer" | "crop" | "price_per_kg" | "total_kg" | "status">;

/** All lots. Uses the indexer when present, otherwise reads lots 1..n from the chain. */
export function useLots(): UseQueryResult<LotSummary[]> {
  return useQuery({
    queryKey: keys.lots,
    queryFn: async () => {
      if (tc.indexer) {
        try {
          return (await tc.indexer.lots()).map(fromIndexed);
        } catch {
          // fall through to chain reads
        }
      }
      return tc.settlement.lotsFromChain(50);
    },
    refetchInterval: 20_000,
  });
}

export function useLot(id: bigint | null): UseQueryResult<Lot> {
  return useQuery({
    queryKey: keys.lot(id?.toString() ?? ""),
    queryFn: () => tc.settlement.lot(id ?? 0n),
    enabled: id !== null,
  });
}

export function useDeliveries(id: bigint | null): UseQueryResult<Delivery[]> {
  return useQuery({
    queryKey: keys.deliveries(id?.toString() ?? ""),
    queryFn: () => tc.settlement.deliveries(id ?? 0n),
    enabled: id !== null,
  });
}

/** Weights farmers signed for, in the order of the deliveries. Null before contracts v0.4.0. */
export function useSignatures(id: bigint | null): UseQueryResult<(bigint | null)[] | null> {
  return useQuery({
    queryKey: keys.signatures(id?.toString() ?? ""),
    queryFn: () => tc.settlement.signatures(id ?? 0n),
    enabled: id !== null,
  });
}

/** When a farmer's debt is due, or null if there is no line or no due dates yet. */
export function useDueAt(address: string | null): UseQueryResult<bigint | null> {
  return useQuery({
    queryKey: keys.due(address ?? ""),
    queryFn: () => tc.voucher.dueAt(address ?? ""),
    enabled: enabled(address),
  });
}

export function useLateRepayments(address: string | null): UseQueryResult<number | null> {
  return useQuery({
    queryKey: keys.late(address ?? ""),
    queryFn: () => tc.voucher.lateRepayments(address ?? ""),
    enabled: enabled(address),
  });
}

export function useIsPendingDealer(address: string | null): UseQueryResult<boolean> {
  return useQuery({
    queryKey: keys.pending(address ?? ""),
    queryFn: () => tc.voucher.isPendingDealer(address ?? ""),
    enabled: enabled(address),
  });
}

/** Guardian and lending caps. Null before contracts v0.4.0. */
export function useControls(): UseQueryResult<LendingControls | null> {
  return useQuery({ queryKey: keys.controls, queryFn: () => tc.voucher.controls(), staleTime: 60_000 });
}

/** The co-op's own money at risk. Null before contracts v0.4.0. */
export function useReserve(): UseQueryResult<Reserve | null> {
  return useQuery({ queryKey: keys.reserve, queryFn: () => tc.pool.reserve(), staleTime: 60_000 });
}

/** Indexer-only data. Resolves to null when there is no indexer or it is unreachable. */
export function useIndexer<T>(
  name: string,
  fn: (idx: NonNullable<typeof tc.indexer>) => Promise<T>,
  deps: readonly unknown[] = [],
): UseQueryResult<T | null> {
  return useQuery({
    queryKey: [...keys.idx, name, ...deps],
    queryFn: async () => {
      if (!tc.indexer) return null;
      try {
        return await fn(tc.indexer);
      } catch {
        return null;
      }
    },
    refetchInterval: 20_000,
  });
}

/** Run a contract write and refresh everything it may have changed. */
export function useTx<A extends unknown[], T>(
  run: (...args: A) => Promise<TxResult<T>>,
): ReturnType<typeof useMutation<TxResult<T>, Error, A>> {
  const qc = useQueryClient();
  return useMutation<TxResult<T>, Error, A>({
    mutationFn: (args: A) => run(...args),
    onSuccess: async () => {
      await qc.invalidateQueries();
    },
  });
}

function fromIndexed(l: IndexedLot): LotSummary {
  const status = (l.status.charAt(0).toUpperCase() + l.status.slice(1)) as Lot["status"];
  return {
    id: BigInt(l.id),
    buyer: l.buyer,
    crop: l.crop,
    price_per_kg: BigInt(l.price_per_kg),
    total_kg: BigInt(l.total_kg),
    status,
  };
}
