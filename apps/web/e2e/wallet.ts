import type { Page } from "@playwright/test";

export const TESTNET = "Test SDF Network ; September 2015";

/**
 * Stands in for the Freighter extension by answering the messages its API posts to the page.
 * `sign` runs in Node, so a test key never enters the browser.
 */
export async function fakeFreighter(
  page: Page,
  opts: { address: string; passphrase: string; sign?: (xdr: string) => string },
): Promise<void> {
  await page.exposeFunction("__sign", (xdr: string) => {
    if (!opts.sign) throw new Error("this test must not sign");
    return opts.sign(xdr);
  });
  await page.addInitScript(({ address, passphrase }) => {
    localStorage.setItem("tillcredit.wallet.connected", "1");
    window.addEventListener("message", (e: MessageEvent) => {
      const m = e.data as { source?: string; messageId?: number; type?: string; transactionXdr?: string };
      if (m?.source !== "FREIGHTER_EXTERNAL_MSG_REQUEST") return;
      const reply = (body: object): void =>
        window.postMessage({ source: "FREIGHTER_EXTERNAL_MSG_RESPONSE", messagedId: m.messageId, ...body }, "*");
      if (m.type === "REQUEST_CONNECTION_STATUS") reply({ isConnected: true });
      if (m.type === "REQUEST_PUBLIC_KEY" || m.type === "REQUEST_ACCESS") reply({ publicKey: address });
      if (m.type === "REQUEST_NETWORK_DETAILS")
        reply({ networkDetails: { network: "X", networkUrl: "", networkPassphrase: passphrase } });
      if (m.type === "SUBMIT_TRANSACTION")
        void (window as unknown as { __sign: (x: string) => Promise<string> })
          .__sign(m.transactionXdr ?? "")
          .then((signedTransaction) => reply({ signedTransaction, signerAddress: address }));
    });
  }, opts);
}
