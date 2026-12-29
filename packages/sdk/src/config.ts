/** Everything the SDK needs to reach one deployment of TillCredit. */
export interface NetworkConfig {
  /** Soroban RPC endpoint. */
  rpcUrl: string;
  networkPassphrase: string;
  /** Any funded account. Used only as the source of read-only simulations. */
  readOnlySource: string;
  contracts: {
    token: string;
    creditPool: string;
    inputVoucher: string;
    harvestSettlement: string;
  };
  /** Classic asset string `CODE:ISSUER` backing the token contract. */
  tokenAsset: string;
  /** Block explorer base, e.g. https://stellar.expert/explorer/testnet */
  explorerUrl: string;
}

export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

/** The public TillCredit testnet deployment (contracts v0.3.0, upgraded in place 29 Dec 2026). */
export const TESTNET: NetworkConfig = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: TESTNET_PASSPHRASE,
  readOnlySource: "GDG5MYHEHIRESWTR7L2QOL2ZH3KA2CB2PWAZGA3ZNN67SLN2JIRUKRSR",
  contracts: {
    token: "CDRWWVKUDTJXYFRDQJLV7P5FRZXHZ2C73FJPG7RDRBCY5MBEIUK4BZZ2",
    creditPool: "CCG2N6DMY2VBSOHWXS3NBU7LGRVSR4GDZWD4O3DWMET3NYJYA4KV6XE2",
    inputVoucher: "CDBV2FAZEBXJ3OCKW2VAO42NP3CBTYWIUI4P4OIHE2VUJCCX63IDCBCX",
    harvestSettlement: "CBQXI6FE3WRO4IRSWWRPPNGCT3QOFQGBDX7G4QPA44FYTHCMCYOBNIOU",
  },
  tokenAsset: "TUSDC:GD7ZCFI3RSQMW7UNFK7SZ25QGGJ2JXTOA3DPBSOSV5AHVHYAMZO5VGBV",
  explorerUrl: "https://stellar.expert/explorer/testnet",
};
