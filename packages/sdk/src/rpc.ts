import {
  Account,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  rpc,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./config";
import { decodeContractError, isMissingFunction, type ContractName } from "./errors";

/** Anything that can sign a transaction envelope: Freighter, a passkey kit, a test keypair. */
export interface Signer {
  address: string;
  signTransaction(xdrEnvelope: string, networkPassphrase: string): Promise<string>;
}

export interface TxResult<T> {
  hash: string;
  value: T | undefined;
}

const servers = new Map<string, rpc.Server>();
export function server(cfg: NetworkConfig): rpc.Server {
  let s = servers.get(cfg.rpcUrl);
  if (!s) {
    s = new rpc.Server(cfg.rpcUrl, { allowHttp: cfg.rpcUrl.startsWith("http://") });
    servers.set(cfg.rpcUrl, s);
  }
  return s;
}

/** Call a read-only contract function by simulation. Needs no wallet. */
export async function read<T>(
  cfg: NetworkConfig,
  contract: ContractName | "token",
  contractId: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<T> {
  const source = new Account(cfg.readOnlySource, "0");
  const tx = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: cfg.networkPassphrase })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await server(cfg).simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw decodeContractError(sim.error, contract === "token" ? undefined : contract);
  }
  if (!sim.result) throw new Error(`${method}: simulation returned no result`);
  return scValToNative(sim.result.retval) as T;
}

/** Like `read`, but gives `fallback` if the deployed contract is too old to have the function. */
export async function readSince<T>(call: Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (e) {
    if (isMissingFunction(e)) return fallback();
    throw e;
  }
}

/**
 * Build, simulate (footprint + auth), sign, send and wait for a contract call.
 * Throws `ContractError` with a readable message if simulation fails.
 */
export async function write<T>(
  cfg: NetworkConfig,
  signer: Signer,
  contract: ContractName | "token",
  contractId: string,
  method: string,
  args: xdr.ScVal[],
): Promise<TxResult<T>> {
  const s = server(cfg);
  const source = await s.getAccount(signer.address);
  const built = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: cfg.networkPassphrase })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(60)
    .build();

  const sim = await s.simulateTransaction(built);
  if (rpc.Api.isSimulationError(sim)) {
    throw decodeContractError(sim.error, contract === "token" ? undefined : contract);
  }
  const prepared = rpc.assembleTransaction(built, sim).build();
  const signedXdr = await signer.signTransaction(prepared.toXDR(), cfg.networkPassphrase);
  const signed = TransactionBuilder.fromXDR(signedXdr, cfg.networkPassphrase);
  return submit<T>(cfg, signed);
}

/** Send a signed envelope and wait for the final status. */
export async function submit<T>(
  cfg: NetworkConfig,
  signed: ReturnType<typeof TransactionBuilder.fromXDR>,
): Promise<TxResult<T>> {
  const s = server(cfg);
  const sent = await s.sendTransaction(signed);
  if (sent.status === "ERROR") {
    throw new Error(`Transaction rejected: ${sent.errorResult?.result.toXDR("base64") ?? "unknown"}`);
  }
  const done = await s.pollTransaction(sent.hash, { attempts: 30 });
  if (done.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(`Transaction ${sent.hash} ended as ${done.status}`);
  }
  return {
    hash: sent.hash,
    value: done.returnValue ? (scValToNative(done.returnValue) as T) : undefined,
  };
}

export function txUrl(cfg: NetworkConfig, hash: string): string {
  return `${cfg.explorerUrl}/tx/${hash}`;
}

export function contractUrl(cfg: NetworkConfig, id: string): string {
  return `${cfg.explorerUrl}/contract/${id}`;
}
