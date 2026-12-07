import { TillCredit, type NetworkConfig } from "@tillcredit/sdk";
import { env } from "./env";

export const config: NetworkConfig = {
  rpcUrl: env.NEXT_PUBLIC_RPC_URL,
  networkPassphrase: env.NEXT_PUBLIC_NETWORK_PASSPHRASE,
  readOnlySource: env.NEXT_PUBLIC_READONLY_SOURCE,
  contracts: {
    token: env.NEXT_PUBLIC_TOKEN_CONTRACT_ID,
    creditPool: env.NEXT_PUBLIC_CREDIT_POOL_ID,
    inputVoucher: env.NEXT_PUBLIC_INPUT_VOUCHER_ID,
    harvestSettlement: env.NEXT_PUBLIC_HARVEST_SETTLEMENT_ID,
  },
  tokenAsset: env.NEXT_PUBLIC_TOKEN_ASSET,
  explorerUrl: env.NEXT_PUBLIC_EXPLORER_URL,
};

export const tc = new TillCredit(config, env.NEXT_PUBLIC_INDEXER_URL || undefined);

export const TOKEN_CODE = env.NEXT_PUBLIC_TOKEN_ASSET.split(":")[0] ?? "TUSDC";
