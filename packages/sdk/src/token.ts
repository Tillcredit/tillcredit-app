import { Asset, BASE_FEE, Keypair, Operation, StrKey, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config.js";
import { read, server, submit, type Signer, type TxResult } from "./rpc.js";
import { addr } from "./scval.js";

export function tokenAsset(cfg: NetworkConfig): Asset {
  const [code, issuer] = cfg.tokenAsset.split(":");
  if (!code || !issuer) throw new Error(`bad tokenAsset "${cfg.tokenAsset}"`);
  return new Asset(code, issuer);
}

/** Token balance in base units. A classic account without a trustline has 0. */
export async function balanceOf(cfg: NetworkConfig, owner: string): Promise<bigint> {
  if (StrKey.isValidEd25519PublicKey(owner) && !(await hasTrustline(cfg, owner))) return 0n;
  return read<bigint>(cfg, "token", cfg.contracts.token, "balance", [addr(owner)]);
}

/**
 * Classic (G…) accounts must trust the asset before they can hold it. Contract (C…)
 * accounts such as passkey smart wallets never need a trustline.
 */
export async function hasTrustline(cfg: NetworkConfig, account: string): Promise<boolean> {
  if (!StrKey.isValidEd25519PublicKey(account)) return true;
  const asset = tokenAsset(cfg);
  if (asset.getIssuer() === account) return true;
  const key = xdr.LedgerKey.trustline(
    new xdr.LedgerKeyTrustLine({
      accountId: Keypair.fromPublicKey(account).xdrAccountId(),
      asset: asset.toTrustLineXDRObject(),
    }),
  );
  const res = await server(cfg).getLedgerEntries(key);
  return res.entries.length > 0;
}

/** Add the token trustline to the signer's classic account. */
export async function addTrustline(cfg: NetworkConfig, signer: Signer): Promise<TxResult<void>> {
  const source = await server(cfg).getAccount(signer.address);
  const tx = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: cfg.networkPassphrase })
    .addOperation(Operation.changeTrust({ asset: tokenAsset(cfg) }))
    .setTimeout(60)
    .build();
  const signedXdr = await signer.signTransaction(tx.toXDR(), cfg.networkPassphrase);
  return submit<void>(cfg, TransactionBuilder.fromXDR(signedXdr, cfg.networkPassphrase));
}

/** Whether an account exists on the network (has been funded). */
export async function accountExists(cfg: NetworkConfig, account: string): Promise<boolean> {
  try {
    await server(cfg).getAccount(account);
    return true;
  } catch {
    return false;
  }
}
