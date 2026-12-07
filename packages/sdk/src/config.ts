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

/** The public TillCredit testnet deployment (Dec 2026). */
export const TESTNET: NetworkConfig = {
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: TESTNET_PASSPHRASE,
  readOnlySource: "GDG5MYHEHIRESWTR7L2QOL2ZH3KA2CB2PWAZGA3ZNN67SLN2JIRUKRSR",
  contracts: {
    token: "CDRWWVKUDTJXYFRDQJLV7P5FRZXHZ2C73FJPG7RDRBCY5MBEIUK4BZZ2",
    creditPool: "CDVDQHT64F23WSYKJI5S5OAB23OF2N4DPMY4XR6ILZXZDNRLPETGXOLC",
    inputVoucher: "CBQLEXWSR7TIDWC223266VFYLCJZ5F2CN4DLYGZ6BPZ3N2XTHVZ36SMR",
    harvestSettlement: "CB4RRVJM5WMP5C2LYIZYPBDW6HV7UILMU4I2GGWMFBZJ6CJNXN26JTFD",
  },
  tokenAsset: "TUSDC:GD7ZCFI3RSQMW7UNFK7SZ25QGGJ2JXTOA3DPBSOSV5AHVHYAMZO5VGBV",
  explorerUrl: "https://stellar.expert/explorer/testnet",
};
