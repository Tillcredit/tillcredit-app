# Changelog

## Unreleased

### Added

- **Who protects your money** on the Fund page: the guardian, the co-op's own money at risk and the lending
  caps. Pools without them carry a warning. Needs contracts v0.4.0, like the next four.
- **Safeguards** card for the co-op admin and the guardian.
- **Farmers answer for their weight** on the lot page. The buyer sees any dispute before paying, and the
  co-op can correct a wrong weight.
- **Repay by** date for farmers, late repayments in the credit history, and more time from the co-op.
- **Write off** is off until the debt is due.
- **QR code for dealers.** The farmer scans it instead of typing a 56-character address.
- **The farmer's page in Swahili.** It still needs a native speaker's check, and says so.
- SDK: `controls`, `reserve`, `signatures`, `dueAt`, `lateRepayments`, `dealerWindow` and the matching writes.
- **Last 30 days** on the home page: money spent at dealers, repaid to the pool and paid to farmers, per
  day. The charts share one scale, work from the keyboard, and have a table. They stay hidden when the
  indexer does not have `/v1/stats/daily`.
- SDK: `indexer.daily({ from, to })`.

### Fixed

- The home page gave a different finance gap than the documentation. Both now use ISF Advisors (2025).

## v0.3.0 (2026-12-29)

### Added

- **Waiting in line for lent-out money.** Asking for more than the pool has free now offers a place
  in the withdrawal queue instead of an error. The Fund page shows the line, lets a funder cancel,
  and lets anyone pay the people at the front.
- **Settlement progress** on the lot page: farmers paid and batches left, read from the contract.
- **CSV download** of a settled lot for the co-op's books. If the indexer is down, values the contract does not
  keep are left empty, not 0.
- **Field operator** card for the co-op admin, and operator sign-in for credit lines and lots.
- SDK: `available`, `withdrawalQueue`, `waiting`, `requestWithdrawal`, `cancelWithdrawal`,
  `processWithdrawals`, `operator`, `setOperator`.
- Browser tests with a stand-in Freighter wallet, including one that signs real testnet transactions.

### Fixed

- With Freighter on the wrong network, buttons still worked and signing failed with an unclear error.
  Buttons are now off, a notice says how to switch, and the network is checked again before signing.
- "Free to lend" no longer counts money that waiting funders are owed.

### Compatibility

- Works with contracts v0.2.0 and v0.3.0. New parts stay hidden until the deployed contracts have them.

## v0.2.0 (2026-12-24)

### Added

- **Credit history page** (`/record?address=`): any lender can check a farmer's record, with no
  wallet.
- Farmers can repay early, and collect a harvest payout that could not be delivered.
- A notice on every page while the pool is paused, saying what still works.
- Browser tests on the built site, run in CI: every main page must render with the network down.
- SDK: `repay`, `creditRecord`, `held`, `claim`, `paused`, and messages for every new error code.

### Changed

- The buyer pays exactly the total shown on screen. If the lot changed, nothing is charged.
- Lot pages show the levy fixed for that lot, not today's setting.
- `payLot` in the SDK needs the expected total.

## v0.1.0 (2026-12-07)

First release: one page per role, and `@tillcredit/sdk`.
