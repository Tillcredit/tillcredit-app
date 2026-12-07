export * from "./config.js";
export * from "./units.js";
export * from "./scval.js";
export * from "./errors.js";
export * from "./rpc.js";
export * from "./types.js";
export * from "./pool.js";
export * from "./voucher.js";
export * from "./settlement.js";
export * from "./token.js";
export * from "./indexer.js";

import type { NetworkConfig } from "./config.js";
import { IndexerClient } from "./indexer.js";
import { CreditPoolClient } from "./pool.js";
import { HarvestSettlementClient } from "./settlement.js";
import { InputVoucherClient } from "./voucher.js";

/** One object holding every client for a deployment. */
export class TillCredit {
  readonly pool: CreditPoolClient;
  readonly voucher: InputVoucherClient;
  readonly settlement: HarvestSettlementClient;
  readonly indexer: IndexerClient | null;

  constructor(
    readonly config: NetworkConfig,
    indexerUrl?: string,
  ) {
    this.pool = new CreditPoolClient(config);
    this.voucher = new InputVoucherClient(config);
    this.settlement = new HarvestSettlementClient(config);
    this.indexer = indexerUrl ? new IndexerClient(indexerUrl) : null;
  }
}
