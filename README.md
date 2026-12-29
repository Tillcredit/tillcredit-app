<p align="center"><img src=".github/assets/banner.svg" alt="TillCredit" width="100%"></p>

<p align="center">
  <a href="https://github.com/Tillcredit/tillcredit-app/actions/workflows/ci.yml"><img src="https://github.com/Tillcredit/tillcredit-app/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://tillcredit.github.io/tillcredit-app/"><img src="https://img.shields.io/badge/demo-live-65a30d" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/next.js-16-black?logo=next.js" alt="Next.js 16">
  <img src="https://img.shields.io/badge/stellar-testnet-7D00FF?logo=stellar" alt="Stellar testnet">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License"></a>
</p>

# tillcredit-app

The web app and TypeScript SDK for **TillCredit**. With TillCredit, smallholder farmers get seed
and fertilizer on credit from approved agro-dealers. When the cooperative sells the harvest,
the buyer pays once, and the Soroban contracts take the co-op levy and the farmer's debt
before sending the rest to the farmer's wallet.

**Live demo (Stellar testnet):** https://tillcredit.github.io/tillcredit-app/

| Repo | Role |
| --- | --- |
| [tillcredit-contracts](https://github.com/Tillcredit/tillcredit-contracts) | Soroban contracts: pool, voucher, settlement |
| **tillcredit-app** | Next.js app and `@tillcredit/sdk` (this repo) |
| [tillcredit-indexer](https://github.com/Tillcredit/tillcredit-indexer) | Go event indexer and REST API |

**Documentation:** [https://tillcredit.github.io/tillcredit-contracts/](https://tillcredit.github.io/tillcredit-contracts/)

## What's inside

```
packages/sdk   @tillcredit/sdk: typed contract calls (simulate → sign → submit → poll),
               XDR helpers, contract error decoding, indexer client
apps/web       Next.js 16 static export: one page per role, Freighter wallet
```

| Page | Who | Does |
| --- | --- | --- |
| `/pool` | Funder | Deposit and withdraw TUSDC, see share value and outstanding loans |
| `/coop` | Co-op operator | Approve dealers, open credit lines, create lots, record deliveries |
| `/farmer` | Farmer | Credit line, debt, redeeming inputs, early repayment, collecting a held payout |
| `/dealer` | Agro-dealer | Incoming redemptions and invoices |
| `/buyer` | Buyer | Pay a lot, then run `distribute` until it settles |
| `/lot?id=` | Anyone | Lot deliveries and the per-farmer payout breakdown |
| `/record?address=` | Any lender | A farmer's credit history, read from the contract. No wallet needed |
| `/demo` | Reviewer | Fund a new testnet wallet and get a demo credit line |

## Try it in 3 minutes

1. Install [Freighter](https://www.freighter.app/) and switch it to **Testnet**.
2. Open [`/demo`](https://tillcredit.github.io/tillcredit-app/demo/). It funds your account with
   friendbot, adds the TUSDC trustline, and requests a demo credit line.
3. On `/farmer`, redeem inputs at the demo dealer. You can watch the dealer get paid from the pool
   on [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCG2N6DMY2VBSOHWXS3NBU7LGRVSR4GDZWD4O3DWMET3NYJYA4KV6XE2).

TUSDC is a test asset with no value. It is never presented as real USDC.

## Quick start (local)

Requirements: Node 24+ and pnpm 12.

```bash
git clone https://github.com/Tillcredit/tillcredit-app
cd tillcredit-app
pnpm install
cp apps/web/.env.example apps/web/.env.local   # testnet ids are already filled in
pnpm dev                                       # http://localhost:3000
```

```bash
pnpm typecheck && pnpm lint && pnpm test       # types, lint and SDK unit tests
# browser tests on the built site (need Chrome, and any indexer URL: requests to it are answered or blocked)
NEXT_PUBLIC_INDEXER_URL=https://indexer.invalid pnpm build && pnpm --filter @tillcredit/web e2e
TILLCREDIT_LIVE=1 pnpm --filter @tillcredit/sdk test   # adds read-only tests against testnet
# signs real testnet transactions; build with a throwaway deployment's NEXT_PUBLIC_* ids first
TILLCREDIT_STAGE_SECRET=S... pnpm --filter @tillcredit/web exec playwright test -g "withdrawal queue"
pnpm build                                     # static export in apps/web/out
```

Set `NEXT_PUBLIC_INDEXER_URL` to enable history, stats and `/demo` onboarding. Without it, the
app reads directly from the contracts.

## Using the SDK

```ts
import { TillCredit, TESTNET, invoiceHash, toUnits } from "@tillcredit/sdk";

const tc = new TillCredit(TESTNET, "https://<indexer-host>");
const line = await tc.voucher.creditLine(farmer);           // simulated read, no signature
await tc.voucher.redeem(signer, dealer, toUnits("50"), await invoiceHash("INV-0042"));
```

Failed calls throw `ContractError` with the contract, the error code, and a plain-language
message. For example, code 5 on the pool is "The pool does not have enough free funds right
now…", not `Error(Contract, #5)`.

## Contributing

Issues are labelled `app`, `sdk`, `good first issue` and by complexity. Read
[CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, see [SECURITY.md](SECURITY.md).

## Maintainers

| Name | GitHub | Contact |
| --- | --- | --- |
| oluwa1to9-web | [@oluwa1to9-web](https://github.com/oluwa1to9-web) | [Open an issue](https://github.com/Tillcredit/tillcredit-app/issues) |

## Contributors

<a href="https://github.com/Tillcredit/tillcredit-app/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Tillcredit/tillcredit-app" alt="Contributors">
</a>

## License

[Apache-2.0](LICENSE)
