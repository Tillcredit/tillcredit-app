export * from "./config";
export * from "./units";
export * from "./scval";
export * from "./errors";
export * from "./rpc";
export * from "./types";
export * from "./pool";
export * from "./voucher";
export * from "./settlement";
export * from "./payouts";
export * from "./token";
export * from "./indexer";

import type { NetworkConfig } from "./config";
import { IndexerClient } from "./indexer";
import { CreditPoolClient } from "./pool";
import { HarvestSettlementClient } from "./settlement";
import { InputVoucherClient } from "./voucher";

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
