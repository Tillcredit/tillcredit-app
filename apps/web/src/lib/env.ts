import { z } from "zod";

const contractId = z.string().regex(/^C[A-Z2-7]{55}$/, "must be a contract id (C…)");
const account = z.string().regex(/^G[A-Z2-7]{55}$/, "must be an account id (G…)");

const schema = z.object({
  NEXT_PUBLIC_NETWORK: z.literal("testnet"),
  NEXT_PUBLIC_RPC_URL: z.url(),
  NEXT_PUBLIC_NETWORK_PASSPHRASE: z.string().min(1),
  NEXT_PUBLIC_TOKEN_CONTRACT_ID: contractId,
  NEXT_PUBLIC_TOKEN_ASSET: z.string().regex(/^[A-Za-z0-9]{1,12}:G[A-Z2-7]{55}$/),
  NEXT_PUBLIC_CREDIT_POOL_ID: contractId,
  NEXT_PUBLIC_INPUT_VOUCHER_ID: contractId,
  NEXT_PUBLIC_HARVEST_SETTLEMENT_ID: contractId,
  NEXT_PUBLIC_READONLY_SOURCE: account,
  // Empty means "no indexer": pages fall back to on-chain reads only.
  NEXT_PUBLIC_INDEXER_URL: z.union([z.literal(""), z.url()]).transform((u) => u.replace(/\/$/, "")),
  NEXT_PUBLIC_EXPLORER_URL: z.url(),
  // Approved dealer used in the testnet walkthrough. Optional.
  NEXT_PUBLIC_DEMO_DEALER: z.union([z.literal(""), account]),
});

// Each variable is referenced by its full name so Next can inline it at build time.
const parsed = schema.safeParse({
  NEXT_PUBLIC_NETWORK: process.env.NEXT_PUBLIC_NETWORK,
  NEXT_PUBLIC_RPC_URL: process.env.NEXT_PUBLIC_RPC_URL,
  NEXT_PUBLIC_NETWORK_PASSPHRASE: process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE,
  NEXT_PUBLIC_TOKEN_CONTRACT_ID: process.env.NEXT_PUBLIC_TOKEN_CONTRACT_ID,
  NEXT_PUBLIC_TOKEN_ASSET: process.env.NEXT_PUBLIC_TOKEN_ASSET,
  NEXT_PUBLIC_CREDIT_POOL_ID: process.env.NEXT_PUBLIC_CREDIT_POOL_ID,
  NEXT_PUBLIC_INPUT_VOUCHER_ID: process.env.NEXT_PUBLIC_INPUT_VOUCHER_ID,
  NEXT_PUBLIC_HARVEST_SETTLEMENT_ID: process.env.NEXT_PUBLIC_HARVEST_SETTLEMENT_ID,
  NEXT_PUBLIC_READONLY_SOURCE: process.env.NEXT_PUBLIC_READONLY_SOURCE,
  NEXT_PUBLIC_INDEXER_URL: process.env.NEXT_PUBLIC_INDEXER_URL ?? "",
  NEXT_PUBLIC_EXPLORER_URL: process.env.NEXT_PUBLIC_EXPLORER_URL,
  NEXT_PUBLIC_DEMO_DEALER: process.env.NEXT_PUBLIC_DEMO_DEALER ?? "",
});

if (!parsed.success) {
  throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
